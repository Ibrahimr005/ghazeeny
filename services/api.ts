import { supabase } from './supabase';
import type { MealPlanJson } from './types';

async function callEdgeFunction<T>(name: string, body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (error) throw error;
  if (!data) throw new Error(`Edge function ${name} returned no data`);
  return data;
}

export type AiChatResponse = { reply: string; sessionId: string };
export const aiChat = (message: string) =>
  callEdgeFunction<AiChatResponse>('ai-chat', { message });

export type StartSessionResponse = { sessionId: string };
// Ends the current "visit" (Ghazeeny summarises it into long-term memory) and
// opens a fresh one. Ghazeeny still remembers the user across visits.
export const startSession = () =>
  callEdgeFunction<StartSessionResponse>('start-session', {});

export type GenerateMealPlanResponse = { plan: MealPlanJson; planId: string };
export const generateMealPlan = (checkinId?: string) =>
  callEdgeFunction<GenerateMealPlanResponse>('generate-meal-plan', { checkinId });

export type SwapMealResponse = { plan: MealPlanJson };
export const swapMeal = (
  planId: string,
  day: string,
  mealTime: string,
  reason?: string,
) =>
  callEdgeFunction<SwapMealResponse>('swap-meal', { planId, day, mealTime, reason });

export type ParseFoodLogResponse = {
  meal_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meal_time: string;
};
export const parseFoodLog = (description: string) =>
  callEdgeFunction<ParseFoodLogResponse>('parse-food-log', { description });

export type DeleteAccountResponse = { success: boolean };
export const deleteAccount = () =>
  callEdgeFunction<DeleteAccountResponse>('delete-account', {});
