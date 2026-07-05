export type Gender = 'male' | 'female';
export type Goal = 'lose' | 'gain' | 'maintain';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type MealTime = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type SubscriptionTier = 'free' | 'pro';

export type Profile = {
  id: string;
  user_id: string;
  name: string;
  age: number;
  gender: Gender;
  height_cm: number;
  weight_kg: number;
  target_weight_kg: number;
  goal: Goal;
  activity_level: ActivityLevel;
  health_conditions: string[];
  daily_calorie_target: number;
  subscription_tier: SubscriptionTier;
  created_at: string;
};

export type CheckIn = {
  id: string;
  user_id: string;
  week_number: number;
  weight_kg: number;
  waist_cm?: number | null;
  hips_cm?: number | null;
  arms_cm?: number | null;
  notes?: string | null;
  ai_reaction?: string | null;
  checkin_date: string;
};

export type Meal = {
  name_ar: string;
  name_en: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portion?: string;
  notes?: string;
};

export type Day = {
  day: string;
  day_arabic: string;
  meals: Record<MealTime, Meal>;
  total_calories: number;
};

export type MealPlanJson = {
  week: string;
  daily_calories: number;
  days: Day[];
};

export type MealPlan = {
  id: string;
  user_id: string;
  checkin_id?: string | null;
  week_start_date: string;
  plan_json: MealPlanJson;
  is_current: boolean;
  created_at: string;
};

export type FoodLog = {
  id: string;
  user_id: string;
  meal_description: string;
  meal_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meal_time: MealTime;
  logged_at: string;
};

export type ChatMessage = {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
};

export type UserMemory = {
  id: string;
  user_id: string;
  loved_foods: string[];
  hated_foods: string[];
  health_conditions: string[];
  lifestyle_notes?: string | null;
  important_mentions: string[];
  last_updated: string;
};
