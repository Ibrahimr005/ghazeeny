import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import type { CheckIn } from '@/services/types';
import { useAuth } from './useAuth';

type CheckInInput = Pick<CheckIn, 'weight_kg' | 'waist_cm' | 'hips_cm' | 'arms_cm' | 'notes'>;

export function useProgress() {
  const { user } = useAuth();
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('weekly_checkins')
      .select('*')
      .eq('user_id', user.id)
      .order('checkin_date', { ascending: true });
    setCheckins((data ?? []) as CheckIn[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const submit = useCallback(
    async (input: CheckInInput) => {
      if (!user) throw new Error('Not authenticated');
      const week_number = checkins.length + 1;
      const { data, error } = await supabase
        .from('weekly_checkins')
        .insert({ ...input, user_id: user.id, week_number })
        .select()
        .single();
      if (error) throw error;
      setCheckins((prev) => [...prev, data as CheckIn]);
      return data as CheckIn;
    },
    [user, checkins.length],
  );

  const lastCheckin = checkins.length ? checkins[checkins.length - 1] : null;

  return { checkins, lastCheckin, loading, submit, refresh };
}
