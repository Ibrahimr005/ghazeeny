export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type Goal = 'lose' | 'gain' | 'maintain';
export type Gender = 'male' | 'female';

export type CalorieInput = {
  weight: number;
  height: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  goal: Goal;
};

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

const GOAL_DELTA: Record<Goal, number> = {
  lose: -500,
  gain: 500,
  maintain: 0,
};

export function calculateBMR(p: CalorieInput): number {
  const base = (10 * p.weight) + (6.25 * p.height) - (5 * p.age);
  return p.gender === 'male' ? base + 5 : base - 161;
}

export function calculateDailyCalories(p: CalorieInput): number {
  const bmr = calculateBMR(p);
  const tdee = bmr * ACTIVITY_MULTIPLIERS[p.activityLevel];
  return Math.round(tdee + GOAL_DELTA[p.goal]);
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  if (heightM <= 0) return 0;
  return weightKg / (heightM * heightM);
}

export type BMICategory = 'Underweight' | 'Normal' | 'Overweight' | 'Obese';

export function bmiCategory(bmi: number): BMICategory {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export type MacroSplit = { protein: number; carbs: number; fat: number };

export function macroSplit(targetCalories: number, goal: Goal): MacroSplit {
  const proteinPct = goal === 'gain' ? 0.30 : goal === 'lose' ? 0.35 : 0.30;
  const carbsPct = goal === 'gain' ? 0.40 : goal === 'lose' ? 0.35 : 0.45;
  const fatPct = 1 - proteinPct - carbsPct;
  return {
    protein: Math.round((targetCalories * proteinPct) / 4),
    carbs: Math.round((targetCalories * carbsPct) / 4),
    fat: Math.round((targetCalories * fatPct) / 9),
  };
}

export function isoWeekKey(d = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

export function daysSince(iso: string | null | undefined): number {
  if (!iso) return Infinity;
  const ms = Date.now() - new Date(iso).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}
