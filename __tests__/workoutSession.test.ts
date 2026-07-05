import {
  startSession,
  suggestNextSet,
  logSet,
  skipExercise,
  addSet,
  currentExercise,
  isSessionComplete,
  isPersonalRecord,
  exerciseProgressSeries,
  weeklyVolumeByMuscle,
  type SessionTemplate,
  type WorkoutSessionState,
} from '@/utils/workoutSession';

const template: SessionTemplate = {
  dayLabel: 'Push',
  exercises: [
    { exerciseId: 'bench', name: 'Bench Press', targetSets: 3, muscleGroup: 'chest', repScheme: { setsMin: 3, setsMax: 4, repsMin: 8, repsMax: 12, restSeconds: 75 } },
    { exerciseId: 'ohp', name: 'Overhead Press', targetSets: 3, muscleGroup: 'shoulders', repScheme: { setsMin: 3, setsMax: 4, repsMin: 8, repsMax: 12, restSeconds: 75 } },
  ],
};

describe('quick-start — home to active session', () => {
  test('startSession yields an active session in ONE action (≤2 taps rule)', () => {
    const s = startSession(template, { startedAt: '2026-07-04T10:00:00Z' });
    expect(s.endedAt).toBeNull();
    expect(s.currentIndex).toBe(0);
    expect(currentExercise(s)?.name).toBe('Bench Press');
    expect(isSessionComplete(s)).toBe(false);
  });
});

describe('log-set — ≤2 taps to log', () => {
  test('"✓ Done" with suggested values logs a set in ONE action', () => {
    const s0 = startSession(template, { startedAt: '2026-07-04T10:00:00Z' });
    const suggestion = suggestNextSet(s0); // auto-fill (no prior history → seeded default)
    const s1 = logSet(s0, suggestion);
    expect(currentExercise(s1)?.loggedSets).toHaveLength(1);
    expect(currentExercise(s1)?.loggedSets[0].setNumber).toBe(1);
  });

  test('second set auto-fills from the previous logged set', () => {
    let s = startSession(template, { startedAt: '2026-07-04T10:00:00Z' });
    s = logSet(s, { weightKg: 60, reps: 10 });
    expect(suggestNextSet(s)).toMatchObject({ weightKg: 60, reps: 10 });
  });

  test('auto-advances to the next exercise after the last target set', () => {
    let s = startSession(template, { startedAt: '2026-07-04T10:00:00Z' });
    s = logSet(s, { weightKg: 60, reps: 10 });
    s = logSet(s, { weightKg: 60, reps: 10 });
    expect(s.currentIndex).toBe(0);
    s = logSet(s, { weightKg: 60, reps: 10 }); // 3rd = target reached
    expect(s.currentIndex).toBe(1);
    expect(currentExercise(s)?.name).toBe('Overhead Press');
  });

  test('does not mutate the prior state (immutability)', () => {
    const s0 = startSession(template, { startedAt: '2026-07-04T10:00:00Z' });
    logSet(s0, { weightKg: 60, reps: 10 });
    expect(s0.exercises[0].loggedSets).toHaveLength(0);
  });
});

describe('swipe actions', () => {
  test('skipExercise advances without logging', () => {
    const s0 = startSession(template, { startedAt: '2026-07-04T10:00:00Z' });
    const s1 = skipExercise(s0);
    expect(s1.currentIndex).toBe(1);
    expect(s1.exercises[0].loggedSets).toHaveLength(0);
  });

  test('addSet raises the target set count for the current exercise', () => {
    const s0 = startSession(template, { startedAt: '2026-07-04T10:00:00Z' });
    const s1 = addSet(s0);
    expect(s1.exercises[0].targetSets).toBe(4);
  });

  test('completing all exercises marks the session complete', () => {
    let s = startSession(template, { startedAt: '2026-07-04T10:00:00Z' });
    for (let i = 0; i < 6; i++) s = logSet(s, { weightKg: 50, reps: 10 });
    expect(isSessionComplete(s)).toBe(true);
  });
});

describe('PR detection (client mirror of the SQL trigger)', () => {
  test('a heavier effort (weight×reps) beats the prior best', () => {
    expect(isPersonalRecord({ weightKg: 60, reps: 10 }, 70, 10)).toBe(true); // 700 > 600
    expect(isPersonalRecord({ weightKg: 60, reps: 10 }, 60, 8)).toBe(false); // 480 < 600
    expect(isPersonalRecord(null, 40, 5)).toBe(true); // first ever
  });
});

describe('progress analytics', () => {
  const history: WorkoutSessionState[] = [
    { ...startSession(template, { startedAt: '2026-06-01T10:00:00Z' }) },
    { ...startSession(template, { startedAt: '2026-06-08T10:00:00Z' }) },
  ];
  history[0].exercises[0].loggedSets = [{ setNumber: 1, weightKg: 60, reps: 10 }];
  history[1].exercises[0].loggedSets = [{ setNumber: 1, weightKg: 65, reps: 10 }];

  test('exerciseProgressSeries returns one point per session with an est. 1RM', () => {
    const series = exerciseProgressSeries(history, 'bench');
    expect(series).toHaveLength(2);
    expect(series[1].estOneRm).toBeGreaterThan(series[0].estOneRm);
  });

  test('weeklyVolumeByMuscle sums weight×reps per muscle group', () => {
    const vol = weeklyVolumeByMuscle(history);
    expect(vol.chest).toBe(60 * 10 + 65 * 10);
  });
});
