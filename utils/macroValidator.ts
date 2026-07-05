// Deterministic macro validator.
// Given a meal's ingredients (name + grams), a food resolver (name → per-100g
// macros), and macro targets, computes real totals from ground-truth food data
// and reports whether every macro is within tolerance. Used to gate LLM-generated
// meal plans: if pass === false the generator regenerates (max 3 retries).
//
// DB-independent by design — the resolver is injected. In production the resolver
// queries the `foods` table; in tests it reads a fixture map.

export interface FoodMacros {
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
}

export interface Ingredient {
  foodId?: string;
  name: string;
  grams: number;
}

export type FoodResolver = (ingredient: Ingredient) => FoodMacros | null;

export interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MacroBreakdownItem {
  name: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  resolved: boolean;
}

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface ComputeResult {
  totals: MacroTotals;
  breakdown: MacroBreakdownItem[];
  unresolved: string[];
}

export interface MacroValidationResult extends ComputeResult {
  pass: boolean;
  targets: MacroTargets;
  deviationPct: MacroTotals;
  maxDeviationPct: number;
}

const EMPTY_TOTALS = (): MacroTotals => ({ calories: 0, protein: 0, carbs: 0, fat: 0 });

export function computeMacros(ingredients: readonly Ingredient[], resolver: FoodResolver): ComputeResult {
  const totals = EMPTY_TOTALS();
  const breakdown: MacroBreakdownItem[] = [];
  const unresolved: string[] = [];

  for (const ing of ingredients) {
    const food = resolver(ing);
    if (!food) {
      unresolved.push(ing.name);
      breakdown.push({ name: ing.name, grams: ing.grams, calories: 0, protein: 0, carbs: 0, fat: 0, resolved: false });
      continue;
    }
    const k = ing.grams / 100;
    const item: MacroBreakdownItem = {
      name: ing.name,
      grams: ing.grams,
      calories: food.calories_per_100g * k,
      protein: food.protein_per_100g * k,
      carbs: food.carbs_per_100g * k,
      fat: food.fat_per_100g * k,
      resolved: true,
    };
    totals.calories += item.calories;
    totals.protein += item.protein;
    totals.carbs += item.carbs;
    totals.fat += item.fat;
    breakdown.push(item);
  }

  return { totals, breakdown, unresolved };
}

// |actual - target| / target * 100. When target is 0, deviation is 0 if actual
// is also 0, else Infinity (a zero-target macro that has mass is out of spec).
function deviation(actual: number, target: number): number {
  if (target === 0) return actual === 0 ? 0 : Infinity;
  return Math.abs(actual - target) / target * 100;
}

export function validateMacros(
  ingredients: readonly Ingredient[],
  targets: MacroTargets,
  resolver: FoodResolver,
  tolerancePct = 5,
): MacroValidationResult {
  const { totals, breakdown, unresolved } = computeMacros(ingredients, resolver);

  const deviationPct: MacroTotals = {
    calories: deviation(totals.calories, targets.calories),
    protein: deviation(totals.protein, targets.protein),
    carbs: deviation(totals.carbs, targets.carbs),
    fat: deviation(totals.fat, targets.fat),
  };
  const maxDeviationPct = Math.max(
    deviationPct.calories,
    deviationPct.protein,
    deviationPct.carbs,
    deviationPct.fat,
  );

  const pass = unresolved.length === 0 && maxDeviationPct <= tolerancePct;

  return { pass, totals, targets, deviationPct, maxDeviationPct, breakdown, unresolved };
}
