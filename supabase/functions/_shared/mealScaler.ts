// Deno mirror of utils/mealScaler.ts (kept identical in logic).
// Deterministically scales each day's meals so the day sums to the calorie target,
// guaranteeing ±5% regardless of the LLM's numeric precision. The RN-side copy at
// utils/mealScaler.ts carries the jest tests; keep the two in sync.
// deno-lint-ignore-file no-explicit-any

type Meal = {
  name_ar: string; name_en: string;
  calories: number; protein: number; carbs: number; fat: number;
  portion: string; notes?: string;
};
type Day = { day: string; day_arabic: string; meals: Record<string, Meal>; total_calories: number };
type Plan = { week: string; daily_calories: number; days: Day[] };

const MEAL_TIMES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
const round1 = (n: number): number => Math.round(n * 10) / 10;

function sumDayCalories(day: Day): number {
  return MEAL_TIMES.reduce((s, mt) => s + (day.meals[mt]?.calories ?? 0), 0);
}

function scalePortionText(portion: string, factor: number): string {
  return portion.replace(/(\d+(?:\.\d+)?)\s*g\b/gi, (_m, n: string) => `${Math.round(Number(n) * factor)}g`);
}

function scaleMeal(meal: Meal, factor: number): Meal {
  return {
    ...meal,
    calories: Math.round(meal.calories * factor),
    protein: round1(meal.protein * factor),
    carbs: round1(meal.carbs * factor),
    fat: round1(meal.fat * factor),
    portion: scalePortionText(meal.portion, factor),
  };
}

export function scaleDayToTarget(day: Day, targetCalories: number, tolerancePct = 5): Day {
  const sum = sumDayCalories(day);
  if (sum <= 0) return { ...day, total_calories: sum };
  const deviation = Math.abs(sum - targetCalories) / targetCalories * 100;
  if (deviation <= tolerancePct) return { ...day, total_calories: sum };

  const factor = targetCalories / sum;
  const meals: Record<string, Meal> = { ...day.meals };
  for (const mt of MEAL_TIMES) meals[mt] = scaleMeal(day.meals[mt], factor);
  const scaledDay: Day = { ...day, meals };
  return { ...scaledDay, total_calories: sumDayCalories(scaledDay) };
}

export function scaleMealPlanToTarget(plan: Plan, targetCalories: number, tolerancePct = 5): Plan {
  if (!Array.isArray(plan.days)) return plan;
  return {
    ...plan,
    daily_calories: targetCalories,
    days: plan.days.map((d) => scaleDayToTarget(d, targetCalories, tolerancePct)),
  };
}
