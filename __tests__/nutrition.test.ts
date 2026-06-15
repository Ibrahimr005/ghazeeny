import {
  bmiCategory,
  calculateBMI,
  calculateBMR,
  calculateDailyCalories,
  daysSince,
  isoWeekKey,
  macroSplit,
} from '@/utils/nutrition';

describe('calculateBMR (Mifflin-St Jeor)', () => {
  test('applies the +5 offset for male', () => {
    // 10*75 + 6.25*170 - 5*28 + 5 = 1677.5
    const bmr = calculateBMR({
      weight: 75,
      height: 170,
      age: 28,
      gender: 'male',
      activityLevel: 'sedentary',
      goal: 'maintain',
    });
    expect(bmr).toBeCloseTo(1677.5);
  });

  test('applies the -161 offset for female', () => {
    const bmr = calculateBMR({
      weight: 75,
      height: 170,
      age: 28,
      gender: 'female',
      activityLevel: 'sedentary',
      goal: 'maintain',
    });
    expect(bmr).toBeCloseTo(1511.5);
  });
});

describe('calculateDailyCalories', () => {
  test('subtracts 500 kcal for a weight-loss goal', () => {
    const cals = calculateDailyCalories({
      weight: 75,
      height: 170,
      age: 28,
      gender: 'male',
      activityLevel: 'sedentary',
      goal: 'lose',
    });
    // 1677.5 * 1.2 = 2013 -> -500 = 1513
    expect(cals).toBe(1513);
  });

  test('adds 500 kcal for a muscle-gain goal', () => {
    const lose = calculateDailyCalories({
      weight: 75,
      height: 170,
      age: 28,
      gender: 'male',
      activityLevel: 'moderate',
      goal: 'lose',
    });
    const gain = calculateDailyCalories({
      weight: 75,
      height: 170,
      age: 28,
      gender: 'male',
      activityLevel: 'moderate',
      goal: 'gain',
    });
    expect(gain - lose).toBe(1000);
  });
});

describe('calculateBMI / bmiCategory', () => {
  test('computes BMI from kg and cm', () => {
    expect(calculateBMI(75, 170)).toBeCloseTo(25.95, 1);
  });

  test('guards against zero height', () => {
    expect(calculateBMI(75, 0)).toBe(0);
  });

  test('classifies categories at the boundaries', () => {
    expect(bmiCategory(18)).toBe('Underweight');
    expect(bmiCategory(22)).toBe('Normal');
    expect(bmiCategory(27)).toBe('Overweight');
    expect(bmiCategory(31)).toBe('Obese');
  });
});

describe('macroSplit', () => {
  test('splits maintain calories into protein/carbs/fat grams', () => {
    const split = macroSplit(2000, 'maintain');
    expect(split.protein).toBe(150); // 30% / 4
    expect(split.carbs).toBe(225); // 45% / 4
    expect(split.fat).toBe(56); // 25% / 9, rounded
  });
});

describe('isoWeekKey', () => {
  test('formats as YYYY-Www', () => {
    expect(isoWeekKey(new Date('2026-01-15T00:00:00Z'))).toMatch(/^\d{4}-W\d{2}$/);
  });
});

describe('daysSince', () => {
  test('returns Infinity for missing dates', () => {
    expect(daysSince(null)).toBe(Infinity);
    expect(daysSince(undefined)).toBe(Infinity);
  });

  test('returns 0 for just now', () => {
    expect(daysSince(new Date().toISOString())).toBe(0);
  });
});
