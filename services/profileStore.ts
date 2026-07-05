import type { Profile } from './types';

/**
 * Module-level profile store shared by every `useProfile()` caller.
 *
 * Without this, each `useProfile()` call held its own React state, so a profile
 * written during onboarding was invisible to the auth gate — which then bounced
 * the user back into onboarding (the first-run loop). A single shared store
 * means a write in one place is seen everywhere immediately.
 */
export type ProfileState = {
  profile: Profile | null;
  loading: boolean;
};

const initialState: ProfileState = { profile: null, loading: true };

let state: ProfileState = initialState;
const listeners = new Set<() => void>();

export const profileStore = {
  getState: (): ProfileState => state,

  setState: (patch: Partial<ProfileState>): void => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  },

  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  reset: (): void => {
    state = initialState;
    for (const listener of listeners) listener();
  },
};