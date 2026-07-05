// Workout split recommendation engine (pure, deterministic).
// Maps (goal, days/week, level) → a training split with per-day muscle-group
// focus, rep scheme, and progression guidance. DB-independent: exercise rows are
// resolved separately from the `exercises` table when a session is instantiated.

export type WorkoutGoal = 'hypertrophy' | 'strength' | 'endurance' | 'general' | 'fat_loss';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type Equipment = 'full_gym' | 'home_basic' | 'bodyweight';

export interface RepScheme {
  setsMin: number;
  setsMax: number;
  repsMin: number;
  repsMax: number;
  restSeconds: number;
}

export interface WorkoutDayPlan {
  dayNumber: number;
  label: string;
  muscleGroups: string[];
}

export interface SplitPlan {
  name: string;
  daysPerWeek: number;
  goal: WorkoutGoal;
  level: FitnessLevel;
  equipment: Equipment;
  days: WorkoutDayPlan[];
  repScheme: RepScheme;
  exercisesPerSession: number;
  progressionNote: string;
}

export interface RecommendSplitInput {
  goal: WorkoutGoal;
  daysPerWeek: number;
  level: FitnessLevel;
  equipment?: Equipment;
}

const MIN_DAYS = 2;
const MAX_DAYS = 7;

export const SPLIT_NAME_BY_DAYS: Record<number, string> = {
  2: 'Full Body ×2',
  3: 'Full Body A/B',
  4: 'Upper / Lower',
  5: 'Push / Pull / Legs / Upper / Lower',
  6: 'Push / Pull / Legs ×2',
  7: 'PPL ×2 + Active Recovery',
};

const MUSCLE_GROUPS: Record<string, string[]> = {
  'Full Body': ['chest', 'back', 'legs', 'shoulders', 'arms', 'core'],
  Upper: ['chest', 'back', 'shoulders', 'arms'],
  Lower: ['quads', 'hamstrings', 'glutes', 'calves', 'core'],
  Push: ['chest', 'shoulders', 'triceps'],
  Pull: ['back', 'biceps', 'rear delts'],
  Legs: ['quads', 'hamstrings', 'glutes', 'calves'],
  'Active Recovery': ['mobility', 'cardio', 'core'],
};

// Ordered label templates per day count (matches SPLIT_NAME_BY_DAYS).
const DAY_LABELS_BY_COUNT: Record<number, string[]> = {
  2: ['Full Body A', 'Full Body B'],
  3: ['Full Body A', 'Full Body B', 'Full Body A'],
  4: ['Upper', 'Lower', 'Upper', 'Lower'],
  5: ['Push', 'Pull', 'Legs', 'Upper', 'Lower'],
  6: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs'],
  7: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', 'Active Recovery'],
};

const REP_SCHEMES: Record<WorkoutGoal, RepScheme> = {
  hypertrophy: { setsMin: 3, setsMax: 4, repsMin: 8, repsMax: 12, restSeconds: 75 },
  strength: { setsMin: 4, setsMax: 5, repsMin: 3, repsMax: 6, restSeconds: 180 },
  endurance: { setsMin: 3, setsMax: 3, repsMin: 15, repsMax: 20, restSeconds: 45 },
  general: { setsMin: 3, setsMax: 3, repsMin: 8, repsMax: 15, restSeconds: 60 },
  fat_loss: { setsMin: 3, setsMax: 4, repsMin: 12, repsMax: 15, restSeconds: 45 },
};

const PROGRESSION_NOTE: Record<WorkoutGoal, string> = {
  hypertrophy:
    'Add reps until you hit the top of the range on all sets, then add ~2.5kg and drop back to the bottom.',
  strength:
    'Linear progression: add ~2.5kg to the bar each session while you keep all reps; deload 10% after 2 stalls.',
  endurance:
    'Increase reps toward 20, then add a set or reduce rest by 5s before adding load.',
  general:
    'Progress load or reps whenever a session feels easy (RPE < 7); keep form strict.',
  fat_loss:
    'Keep rest short and intensity high; add reps or trim rest before adding weight to preserve density.',
};

// Base label without the A/B suffix, so "Full Body A" maps to the Full Body group.
function muscleGroupsFor(label: string): string[] {
  const base = label.replace(/\s+[A-Z]$/, ''); // strip trailing " A" / " B"
  return [...(MUSCLE_GROUPS[base] ?? MUSCLE_GROUPS[label] ?? [])];
}

function clampDays(days: number): number {
  if (!Number.isFinite(days)) return MIN_DAYS;
  return Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(days)));
}

export function repSchemeFor(goal: WorkoutGoal): RepScheme {
  return { ...REP_SCHEMES[goal] };
}

export function recommendSplit(input: RecommendSplitInput): SplitPlan {
  const daysPerWeek = clampDays(input.daysPerWeek);
  const labels = DAY_LABELS_BY_COUNT[daysPerWeek];
  const equipment = input.equipment ?? 'full_gym';

  const days: WorkoutDayPlan[] = labels.map((label, i) => ({
    dayNumber: i + 1,
    label,
    muscleGroups: muscleGroupsFor(label),
  }));

  // Beginners keep sessions leaner (4), advanced push to 6.
  const exercisesPerSession = input.level === 'beginner' ? 4 : input.level === 'advanced' ? 6 : 5;

  return {
    name: SPLIT_NAME_BY_DAYS[daysPerWeek],
    daysPerWeek,
    goal: input.goal,
    level: input.level,
    equipment,
    days,
    repScheme: repSchemeFor(input.goal),
    exercisesPerSession,
    progressionNote: PROGRESSION_NOTE[input.goal],
  };
}
