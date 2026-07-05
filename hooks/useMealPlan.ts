import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import type { MealPlan } from '@/services/types';
import { useAuth } from './useAuth';
import { generateMealPlan as callGenerate } from '@/services/api';
import { recomputeDayTotals } from '@/utils/mealPlan';

// Defensive: ensure each day's total always equals the sum of its meals, even
// for plans saved before totals were normalised server-side.
function normalize(row: MealPlan | null): MealPlan | null {
  if (!row?.plan_json?.days) return row;
  return { ...row, plan_json: recomputeDayTotals(row.plan_json) };
}

export function useMealPlan() {
  const { user } = useAuth();
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [pastPlans, setPastPlans] = useState<MealPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: current } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_current', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    setPlan(normalize(current as MealPlan | null));
    const { data: past } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_current', false)
      .order('created_at', { ascending: false })
      .limit(10);
    setPastPlans((past ?? []) as MealPlan[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const generate = useCallback(
    async (checkinId?: string) => {
      setGenerating(true);
      try {
        await callGenerate(checkinId);
        await refresh();
      } finally {
        setGenerating(false);
      }
    },
    [refresh],
  );

  return { plan, pastPlans, loading, generating, refresh, generate };
}
