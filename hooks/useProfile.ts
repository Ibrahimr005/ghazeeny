import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import type { Profile } from '@/services/types';
import { useAuth } from './useAuth';

export function useProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) console.error('[useProfile] fetch:', error.message);
    setProfile((data as Profile | null) ?? null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const upsertProfile = useCallback(async (patch: Partial<Profile>) => {
    if (!user) throw new Error('Not authenticated');
    const payload = { ...patch, user_id: user.id };
    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single();
    if (error) throw error;
    setProfile(data as Profile);
    return data as Profile;
  }, [user]);

  return { profile, loading, refresh, upsertProfile };
}
