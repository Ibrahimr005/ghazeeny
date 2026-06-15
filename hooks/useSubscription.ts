import { useProfile } from './useProfile';
import type { SubscriptionTier } from '@/services/types';

export type PlanFeature =
  | 'generate_meal_plan'
  | 'ai_chat'
  | 'swap_meal'
  | 'advanced_analytics';

// Free-tier hard limits enforced server-side; shown in UI for transparency
const FREE_LIMITS: Partial<Record<PlanFeature, number>> = {
  generate_meal_plan: 4,  // per month
  ai_chat: 20,            // per day
  swap_meal: 10,          // per month
};

export const PLAN_NAMES: Record<SubscriptionTier, string> = {
  free: 'Free',
  pro: 'Ghazeeny Pro',
};

export const PRO_PRICE = { monthly: 79, yearly: 599, currency: 'EGP' };

export function useSubscription() {
  const { profile } = useProfile();
  const tier: SubscriptionTier = profile?.subscription_tier ?? 'free';
  const isPro = tier === 'pro';

  function canAccess(feature: PlanFeature): boolean {
    if (isPro) return true;
    return feature in FREE_LIMITS;
  }

  function freeLimit(feature: PlanFeature): number | null {
    if (isPro) return null;
    return FREE_LIMITS[feature] ?? null;
  }

  return { tier, isPro, canAccess, freeLimit, planName: PLAN_NAMES[tier] };
}
