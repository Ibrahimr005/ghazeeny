import type { Day, MealPlanJson, MealTime } from '@/services/types';

const MEAL_TIMES: MealTime[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const DEFAULT_TOLERANCE = 0.12;
// A portion is only useful if it carries a quantity (grams, pieces, etc.).
const HAS_QUANTITY = /\d/;

export function sumDayCalories(day: Day): number {
  return MEAL_TIMES.reduce(
    (sum, mt) => sum + (day.meals?.[mt]?.calories ?? 0),
    0,
  );
}

/**
 * Replaces each day's stated total with the real sum of its meals, so the
 * displayed/stored totals can never disagree with the meals themselves.
 */
export function recomputeDayTotals(plan: MealPlanJson): MealPlanJson {
  return {
    ...plan,
    days: plan.days.map((d) => ({ ...d, total_calories: sumDayCalories(d) })),
  };
}

/**
 * Returns a list of human-readable problems with a generated plan. Empty means
 * the plan is acceptable. Used server-side to decide whether to ask the model
 * to regenerate.
 */
export function validateMealPlanJson(
  plan: MealPlanJson,
  target: number,
  tolerance: number = DEFAULT_TOLERANCE,
): string[] {
  const issues: string[] = [];
  const lo = target * (1 - tolerance);
  const hi = target * (1 + tolerance);
  for (const day of plan.days ?? []) {
    const total = sumDayCalories(day);
    if (total < lo || total > hi) {
      issues.push(
        `${day.day} total ${total} kcal is outside ${Math.round(lo)}-${Math.round(
          hi,
        )} kcal (target ${target}).`,
      );
    }
    for (const mt of MEAL_TIMES) {
      const portion = day.meals?.[mt]?.portion ?? '';
      if (!HAS_QUANTITY.test(portion)) {
        issues.push(`${day.day} ${mt} portion has no quantity/grams: "${portion}".`);
      }
    }
  }
  return issues;
}