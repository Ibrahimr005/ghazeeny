import { scaleDayToTarget, scaleMealPlanToTarget } from '@/utils/mealScaler';

const meal = (calories: number, portion: string, protein = 10, carbs = 20, fat = 5) => ({
  name_ar: 'وجبة', name_en: 'meal', calories, protein, carbs, fat, portion,
});

const day = (b: number, l: number, d: number, s: number) => ({
  day: 'Sunday', day_arabic: 'الأحد',
  meals: {
    breakfast: meal(b, 'عيش بلدي رغيف (60g) + فول 200g'),
    lunch: meal(l, 'أرز 150g + فراخ 150g'),
    dinner: meal(d, 'سمك 200g'),
    snack: meal(s, 'زبادي 100g + موزة'),
  },
  total_calories: b + l + d + s,
});

describe('scaleDayToTarget', () => {
  test('brings an under-target day up to within ±5%', () => {
    const scaled = scaleDayToTarget(day(300, 400, 350, 150), 2000); // sums to 1200
    const total = ['breakfast', 'lunch', 'dinner', 'snack'].reduce(
      (s, k) => s + scaled.meals[k as 'breakfast'].calories, 0);
    expect(Math.abs(total - 2000) / 2000).toBeLessThanOrEqual(0.05);
    expect(scaled.total_calories).toBe(total);
  });

  test('scales gram quantities in the portion text proportionally', () => {
    const scaled = scaleDayToTarget(day(300, 400, 350, 150), 2400); // factor 2.0
    // lunch "أرز 150g + فراخ 150g" → grams roughly double
    expect(scaled.meals.lunch.portion).toMatch(/300g/);
  });

  test('leaves a day already within tolerance unchanged (numbers)', () => {
    const d = day(500, 600, 650, 250); // 2000
    const scaled = scaleDayToTarget(d, 2000);
    expect(scaled.meals.breakfast.calories).toBe(500);
  });

  test('does not mutate the input day', () => {
    const d = day(300, 400, 350, 150);
    scaleDayToTarget(d, 2000);
    expect(d.meals.breakfast.calories).toBe(300);
  });

  test('scales macros proportionally with calories', () => {
    const scaled = scaleDayToTarget(day(300, 400, 350, 150), 2400); // factor 2.0
    expect(scaled.meals.dinner.protein).toBeCloseTo(20, 0); // 10 → ~20
  });
});

describe('scaleMealPlanToTarget', () => {
  test('scales every day and every day lands within ±5%', () => {
    const plan = {
      week: '2026-W27', daily_calories: 2000,
      days: [day(300, 400, 350, 150), day(800, 900, 850, 700)],
    };
    const scaled = scaleMealPlanToTarget(plan, 2000);
    for (const dd of scaled.days) {
      const total = ['breakfast', 'lunch', 'dinner', 'snack'].reduce(
        (s, k) => s + dd.meals[k as 'breakfast'].calories, 0);
      expect(Math.abs(total - 2000) / 2000).toBeLessThanOrEqual(0.05);
    }
  });
});
