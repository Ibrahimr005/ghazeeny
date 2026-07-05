import { profileStore } from '@/services/profileStore';

describe('profileStore (shared profile state)', () => {
  beforeEach(() => profileStore.reset());

  test('starts empty and loading', () => {
    expect(profileStore.getState()).toEqual({ profile: null, loading: true });
  });

  test('setState merges patches without dropping other fields', () => {
    profileStore.setState({ loading: false });
    expect(profileStore.getState()).toEqual({ profile: null, loading: false });
  });

  // This is the onboarding-loop fix: a write in one place is visible everywhere.
  test('shares state across independent reads', () => {
    const readFromGate = () => profileStore.getState();
    const readFromOnboarding = () => profileStore.getState();
    profileStore.setState({
      profile: { user_id: 'u1', daily_calorie_target: 2000 } as any,
      loading: false,
    });
    expect(readFromGate().profile).toBe(readFromOnboarding().profile);
    expect(readFromGate().profile?.daily_calorie_target).toBe(2000);
  });

  test('notifies subscribers on change and stops after unsubscribe', () => {
    let calls = 0;
    const unsub = profileStore.subscribe(() => {
      calls++;
    });
    profileStore.setState({ loading: false });
    expect(calls).toBe(1);
    unsub();
    profileStore.setState({ loading: true });
    expect(calls).toBe(1);
  });

  test('getState returns a stable reference when unchanged (useSyncExternalStore contract)', () => {
    expect(profileStore.getState()).toBe(profileStore.getState());
  });

  test('reset clears to initial state', () => {
    profileStore.setState({ profile: {} as any, loading: false });
    profileStore.reset();
    expect(profileStore.getState()).toEqual({ profile: null, loading: true });
  });
});