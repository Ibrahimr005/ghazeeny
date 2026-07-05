// Workout session interaction model (pure, immutable).
// Encodes the ≤2-tap tracking flow as discrete actions so the UI stays thin and
// the tap-count guarantees are unit-testable:
//   • quick-start: startSession() → active session in ONE action.
//   • log a set:  suggestNextSet() auto-fills, logSet() confirms in ONE action
//     (or edit-then-confirm = two). logSet auto-advances when a target is met.
// Client-side isPersonalRecord() mirrors the DB trg_detect_pr trigger so the UI
// can flag a PR instantly without waiting for a round-trip.

import type { RepScheme } from './workoutSplit';

export interface LoggedSet {
  setNumber: number;
  weightKg: number;
  reps: number;
}

export interface SessionExerciseTemplate {
  exerciseId: string;
  name: string;
  targetSets: number;
  muscleGroup: string;
  repScheme: RepScheme;
}

export interface SessionTemplate {
  dayLabel: string;
  exercises: SessionExerciseTemplate[];
}

export interface SessionExercise extends SessionExerciseTemplate {
  loggedSets: LoggedSet[];
}

export interface WorkoutSessionState {
  dayLabel: string;
  exercises: SessionExercise[];
  currentIndex: number;
  startedAt: string;
  endedAt: string | null;
}

export interface SetInput {
  weightKg: number;
  reps: number;
}

const DEFAULT_SUGGESTION: SetInput = { weightKg: 20, reps: 10 };

export function startSession(
  template: SessionTemplate,
  opts: { startedAt: string },
): WorkoutSessionState {
  return {
    dayLabel: template.dayLabel,
    exercises: template.exercises.map((e) => ({ ...e, loggedSets: [] })),
    currentIndex: 0,
    startedAt: opts.startedAt,
    endedAt: null,
  };
}

export function currentExercise(state: WorkoutSessionState): SessionExercise | null {
  return state.exercises[state.currentIndex] ?? null;
}

export function isSessionComplete(state: WorkoutSessionState): boolean {
  return state.exercises.every((e) => e.loggedSets.length >= e.targetSets);
}

// Auto-fill the next set: repeat the last logged set for this exercise, else the
// last logged set of any exercise, else a gentle default. Keeps "✓ Done" one tap.
export function suggestNextSet(state: WorkoutSessionState): SetInput {
  const ex = currentExercise(state);
  const last = ex?.loggedSets.at(-1);
  if (last) return { weightKg: last.weightKg, reps: last.reps };
  for (let i = state.currentIndex - 1; i >= 0; i--) {
    const prev = state.exercises[i].loggedSets.at(-1);
    if (prev) return { weightKg: prev.weightKg, reps: prev.reps };
  }
  return { ...DEFAULT_SUGGESTION };
}

function advanceIfNeeded(state: WorkoutSessionState, index: number): number {
  const ex = state.exercises[index];
  if (ex && ex.loggedSets.length >= ex.targetSets && index < state.exercises.length - 1) {
    return index + 1;
  }
  return index;
}

export function logSet(state: WorkoutSessionState, input: SetInput): WorkoutSessionState {
  const idx = state.currentIndex;
  const exercises = state.exercises.map((e, i) => {
    if (i !== idx) return e;
    const setNumber = e.loggedSets.length + 1;
    return { ...e, loggedSets: [...e.loggedSets, { setNumber, ...input }] };
  });
  const next: WorkoutSessionState = { ...state, exercises };
  return { ...next, currentIndex: advanceIfNeeded(next, idx) };
}

export function skipExercise(state: WorkoutSessionState): WorkoutSessionState {
  const nextIndex = Math.min(state.currentIndex + 1, state.exercises.length - 1);
  return { ...state, currentIndex: nextIndex };
}

export function addSet(state: WorkoutSessionState): WorkoutSessionState {
  const idx = state.currentIndex;
  const exercises = state.exercises.map((e, i) =>
    i === idx ? { ...e, targetSets: e.targetSets + 1 } : e,
  );
  return { ...state, exercises };
}

export interface PriorBest {
  weightKg: number;
  reps: number;
}

// Mirrors trg_detect_pr: a new effort is a PR when weight×reps beats the prior
// best (estimated-1RM proxy). Null prior best → first record is always a PR.
export function isPersonalRecord(prior: PriorBest | null, weightKg: number, reps: number): boolean {
  if (!prior) return true;
  return weightKg * reps > prior.weightKg * prior.reps;
}

// Epley estimated 1RM: weight × (1 + reps/30). Uses the heaviest logged set.
function estOneRm(sets: LoggedSet[]): number {
  return sets.reduce((max, s) => Math.max(max, s.weightKg * (1 + s.reps / 30)), 0);
}

export interface ProgressPoint {
  date: string;
  estOneRm: number;
}

export function exerciseProgressSeries(
  sessions: readonly WorkoutSessionState[],
  exerciseId: string,
): ProgressPoint[] {
  return sessions
    .map((s) => {
      const ex = s.exercises.find((e) => e.exerciseId === exerciseId);
      if (!ex || ex.loggedSets.length === 0) return null;
      return { date: s.startedAt, estOneRm: estOneRm(ex.loggedSets) };
    })
    .filter((p): p is ProgressPoint => p !== null);
}

export function weeklyVolumeByMuscle(
  sessions: readonly WorkoutSessionState[],
): Record<string, number> {
  const vol: Record<string, number> = {};
  for (const s of sessions) {
    for (const ex of s.exercises) {
      const setVol = ex.loggedSets.reduce((sum, set) => sum + set.weightKg * set.reps, 0);
      if (setVol > 0) vol[ex.muscleGroup] = (vol[ex.muscleGroup] ?? 0) + setVol;
    }
  }
  return vol;
}
