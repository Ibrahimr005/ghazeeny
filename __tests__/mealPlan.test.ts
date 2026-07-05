import {
  recomputeDayTotals,
  sumDayCalories,
  validateMealPlanJson,
} from '@/utils/mealPlan';
import type { MealPlanJson } from '@/services/types';

const meal = (calories: number, portion = '200g') => ({
  name_ar: 'x',
  name_en: 'x',
  calories,
  protein: 0,
  carbs: 0,
  fat: 0,
  portion,
});

const dayWith = (b: number, l: number, d: number, s: number, statedTotal: number) => ({
  day: 'Sunday',
  day_arabic: 'الأحد',
  meals: {
    breakfast: meal(b),
    lunch: meal(l),
    dinner: meal(d),
    snack: meal(s),
  },
  total_calories: statedTotal,
});

describe('sumDayCalories', () => {
  test('sums the four meals regardless of the stated total', () => {
    expect(sumDayCalories(dayWith(420, 500, 550, 170, 9999))).toBe(1640);
  });
});

describe('recomputeDayTotals', () => {
  test('overwrites each stated total with the real sum of its meals', () => {
    const plan: MealPlanJson = {
      week: '2026-W25',
      daily_calories: 2140,
      days: [dayWith(420, 500, 550, 170, 2140)],
    };
    const fixed = recomputeDayTotals(plan);
    expect(fixed.days[0].total_calories).toBe(1640);
  });

  test('does not mutate the input plan', () => {
    const plan: MealPlanJson = {
      week: '2026-W25',
      daily_calories: 2140,
      days: [dayWith(420, 500, 550, 170, 2140)],
    };
    recomputeDayTotals(plan);
    expect(plan.days[0].total_calories).toBe(2140);
  });
});

describe('validateMealPlanJson', () => {
  test('flags a day whose calories are far below the target', () => {
    const plan: MealPlanJson = {
      week: '2026-W25',
      daily_calories: 2140,
      days: [dayWith(420, 500, 550, 170, 1640)], // 1640 vs 2140 target = 23% low
    };
    const issues = validateMealPlanJson(plan, 2140);
    expect(issues.some((i) => i.toLowerCase().includes('sunday'))).toBe(true);
  });

  test('passes a balanced day within tolerance with gram portions', () => {
    const plan: MealPlanJson = {
      week: '2026-W25',
      daily_calories: 2000,
      days: [dayWith(500, 600, 650, 250, 2000)], // sums to 2000
    };
    expect(validateMealPlanJson(plan, 2000)).toEqual([]);
  });

  test('flags a portion that has no gram/quantity detail', () => {
    const plan: MealPlanJson = {
      week: '2026-W25',
      daily_calories: 2000,
      days: [
        {
          ...dayWith(500, 600, 650, 250, 2000),
          meals: {
            breakfast: meal(500, 'a plate'),
            lunch: meal(600),
            dinner: meal(650),
            snack: meal(250),
          },
        },
      ],
    };
    const issues = validateMealPlanJson(plan, 2000);
    expect(issues.some((i) => i.toLowerCase().includes('portion'))).toBe(true);
  });
});