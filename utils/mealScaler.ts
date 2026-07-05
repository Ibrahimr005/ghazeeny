// Deterministic meal-plan portion scaler.
// LLMs (any tier) don't reliably hit a ±5% daily-calorie target. This closes the
// gap deterministically: after generation, scale each day so its meals sum to the
// target — scaling per-meal calories + macros, and the gram quantities embedded in
// the portion text, by the same factor. Guarantees ±5% regardless of the model.

export interface ScalableMeal {
  name_ar: string;
  name_en: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portion: string;
  notes?: string;
}

export interface ScalableDay {
  day: string;
  day_arabic: string;
  meals: Record<'breakfast' | 'lunch' | 'dinner' | 'snack', ScalableMeal>;
  total_calories: number;
}

export interface ScalablePlan {
  week: string;
  daily_calories: number;
  days: ScalableDay[];
}

const MEAL_TIMES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
const round1 = (n: number): number => Math.round(n * 10) / 10;

function sumDayCalories(day: ScalableDay): number {
  return MEAL_TIMES.reduce((s, mt) => s + (day.meals[mt]?.calories ?? 0), 0);
}

// Scale gram quantities inside a portion string, e.g. "أرز 150g" → "أرز 300g".
// Matches "<n>g" and "(<n>g)"; leaves counts like "بيضة" / "رغيف" untouched.
function scalePortionText(portion: string, factor: number): string {
  return portion.replace(/(\d+(?:\.\d+)?)\s*g\b/gi, (_m, n: string) => `${Math.round(Number(n) * factor)}g`);
}

function scaleMeal(meal: ScalableMeal, factor: number): ScalableMeal {
  return {
    ...meal,
    calories: Math.round(meal.calories * factor),
    protein: round1(meal.protein * factor),
    carbs: round1(meal.carbs * factor),
    fat: round1(meal.fat * factor),
    portion: scalePortionText(meal.portion, factor),
  };
}

export function scaleDayToTarget(
  day: ScalableDay,
  targetCalories: number,
  tolerancePct = 5,
): ScalableDay {
  const sum = sumDayCalories(day);
  if (sum <= 0) return { ...day, total_calories: sum };
  const deviation = Math.abs(sum - targetCalories) / targetCalories * 100;
  if (deviation <= tolerancePct) return { ...day, total_calories: sum };

  const factor = targetCalories / sum;
  const meals = { ...day.meals };
  for (const mt of MEAL_TIMES) meals[mt] = scaleMeal(day.meals[mt], factor);
  const scaledDay: ScalableDay = { ...day, meals };
  return { ...scaledDay, total_calories: sumDayCalories(scaledDay) };
}

export function scaleMealPlanToTarget(
  plan: ScalablePlan,
  targetCalories: number,
  tolerancePct = 5,
): ScalablePlan {
  return {
    ...plan,
    daily_calories: targetCalories,
    days: plan.days.map((d) => scaleDayToTarget(d, targetCalories, tolerancePct)),
  };
}
