import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { supabase } from '@/services/supabase';
import type { Profile } from '@/services/types';
import { profileStore } from '@/services/profileStore';
import { useAuth } from './useAuth';

export function useProfile() {
  const { user } = useAuth();
  // Shared store: a profile written here (e.g. during onboarding) is immediately
  // visible to every other useProfile() consumer, including the auth gate.
  const { profile, loading } = useSyncExternalStore(
    profileStore.subscribe,
    profileStore.getState,
    profileStore.getState,
  );

  const refresh = useCallback(async () => {
    if (!user) {
      profileStore.setState({ profile: null, loading: false });
      return;
    }
    profileStore.setState({ loading: true });
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
    profileStore.setState({
      profile: error ? null : ((data as Profile | null) ?? null),
      loading: false,
    });
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const upsertProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (!user) throw new Error('Not authenticated');
      const payload = { ...patch, user_id: user.id };
      const { data, error } = await supabase
        .from('profiles')
        .upsert(payload, { onConflict: 'user_id' })
        .select()
        .single();
      if (error) throw error;
      profileStore.setState({ profile: data as Profile, loading: false });
      return data as Profile;
    },
    [user],
  );

  return { profile, loading, refresh, upsertProfile };
}
