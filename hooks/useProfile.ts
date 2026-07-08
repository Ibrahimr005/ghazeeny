import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { supabase } from '@/services/supabase';
import type { Profile } from '@/services/types';
import { profileStore } from '@/services/profileStore';
import { useAuth } from './useAuth';

export function useProfile() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.id ?? null;
  // Shared store: a profile written here (e.g. during onboarding) is immediately
  // visible to every other useProfile() consumer, including the auth gate.
  const { profile, loading } = useSyncExternalStore(
    profileStore.subscribe,
    profileStore.getState,
    profileStore.getState,
  );

  const refresh = useCallback(async () => {
    // Each useAuth() instance resolves its session asynchronously, so a freshly
    // mounted consumer sees user=null for a tick. Clobbering the SHARED store
    // with null here sent signed-in users into onboarding and oscillated the
    // auth gate between /onboarding and /(tabs) forever. Only clear the store
    // once auth has actually resolved to signed-out.
    if (authLoading) return;
    if (!uid) {
      profileStore.setState({ profile: null, loading: false });
      return;
    }
    profileStore.setState({ loading: true });
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();
    if (error) {
      // Transient fetch failure: keep the last known profile rather than
      // nulling it — a null profile reroutes an existing user to onboarding.
      profileStore.setState({ loading: false });
      return;
    }
    profileStore.setState({
      profile: (data as Profile | null) ?? null,
      loading: false,
    });
  }, [uid, authLoading]);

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
