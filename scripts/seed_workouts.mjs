// agent:workout + agent:db — Seed the workout catalog (exercises, splits, days).
// Mirrors utils/workoutSplit.ts (SPLIT_NAME_BY_DAYS, DAY_LABELS_BY_COUNT,
// MUSCLE_GROUPS). Idempotent: clears + reseeds the catalog tables. The app builds
// a session by matching a day's muscle_groups against the exercises catalog, so
// per-day exercise rows aren't required here. Verifiable via counts + a join.
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = {};
for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
}
const supabase = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const EXERCISES = [
  { name: 'Barbell Bench Press', muscle_group: 'chest', equipment: 'barbell' },
  { name: 'Incline Dumbbell Press', muscle_group: 'chest', equipment: 'dumbbell' },
  { name: 'Push-Up', muscle_group: 'chest', equipment: 'bodyweight' },
  { name: 'Cable Chest Fly', muscle_group: 'chest', equipment: 'cable' },
  { name: 'Deadlift', muscle_group: 'back', equipment: 'barbell' },
  { name: 'Pull-Up', muscle_group: 'back', equipment: 'bodyweight' },
  { name: 'Bent-Over Row', muscle_group: 'back', equipment: 'barbell' },
  { name: 'Lat Pulldown', muscle_group: 'back', equipment: 'cable' },
  { name: 'Seated Cable Row', muscle_group: 'back', equipment: 'cable' },
  { name: 'Overhead Press', muscle_group: 'shoulders', equipment: 'barbell' },
  { name: 'Dumbbell Lateral Raise', muscle_group: 'shoulders', equipment: 'dumbbell' },
  { name: 'Rear Delt Fly', muscle_group: 'shoulders', equipment: 'dumbbell' },
  { name: 'Barbell Curl', muscle_group: 'biceps', equipment: 'barbell' },
  { name: 'Dumbbell Hammer Curl', muscle_group: 'biceps', equipment: 'dumbbell' },
  { name: 'Triceps Pushdown', muscle_group: 'triceps', equipment: 'cable' },
  { name: 'Overhead Triceps Extension', muscle_group: 'triceps', equipment: 'dumbbell' },
  { name: 'Dips', muscle_group: 'triceps', equipment: 'bodyweight' },
  { name: 'Preacher Curl', muscle_group: 'arms', equipment: 'machine' },
  { name: 'Back Squat', muscle_group: 'quads', equipment: 'barbell' },
  { name: 'Leg Press', muscle_group: 'quads', equipment: 'machine' },
  { name: 'Walking Lunge', muscle_group: 'quads', equipment: 'dumbbell' },
  { name: 'Romanian Deadlift', muscle_group: 'hamstrings', equipment: 'barbell' },
  { name: 'Leg Curl', muscle_group: 'hamstrings', equipment: 'machine' },
  { name: 'Hip Thrust', muscle_group: 'glutes', equipment: 'barbell' },
  { name: 'Bulgarian Split Squat', muscle_group: 'glutes', equipment: 'dumbbell' },
  { name: 'Standing Calf Raise', muscle_group: 'calves', equipment: 'machine' },
  { name: 'Goblet Squat', muscle_group: 'legs', equipment: 'dumbbell' },
  { name: 'Plank', muscle_group: 'core', equipment: 'bodyweight' },
  { name: 'Hanging Leg Raise', muscle_group: 'core', equipment: 'bodyweight' },
  { name: 'Cable Crunch', muscle_group: 'core', equipment: 'cable' },
  { name: 'Incline Treadmill Walk', muscle_group: 'cardio', equipment: 'machine' },
  { name: 'Full-Body Mobility Flow', muscle_group: 'mobility', equipment: 'bodyweight' },
];

// Mirrors workoutSplit.ts.
const MUSCLE_GROUPS = {
  'Full Body': ['chest', 'back', 'legs', 'shoulders', 'arms', 'core'],
  Upper: ['chest', 'back', 'shoulders', 'arms'],
  Lower: ['quads', 'hamstrings', 'glutes', 'calves', 'core'],
  Push: ['chest', 'shoulders', 'triceps'],
  Pull: ['back', 'biceps', 'rear delts'],
  Legs: ['quads', 'hamstrings', 'glutes', 'calves'],
  'Active Recovery': ['mobility', 'cardio', 'core'],
};
const SPLITS = [
  { name: 'Full Body ×2', days_per_week: 2, labels: ['Full Body A', 'Full Body B'] },
  { name: 'Full Body A/B', days_per_week: 3, labels: ['Full Body A', 'Full Body B', 'Full Body A'] },
  { name: 'Upper / Lower', days_per_week: 4, labels: ['Upper', 'Lower', 'Upper', 'Lower'] },
  { name: 'Push / Pull / Legs / Upper / Lower', days_per_week: 5, labels: ['Push', 'Pull', 'Legs', 'Upper', 'Lower'] },
  { name: 'Push / Pull / Legs ×2', days_per_week: 6, labels: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs'] },
  { name: 'PPL ×2 + Active Recovery', days_per_week: 7, labels: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', 'Active Recovery'] },
];
const baseLabel = (l) => l.replace(/\s+[A-Z]$/, '');

async function main() {
  // Idempotent reseed (cascade clears days). Delete via an always-true filter.
  await supabase.from('workout_splits').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('exercises').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  const { error: exErr } = await supabase.from('exercises').insert(EXERCISES);
  if (exErr) throw exErr;

  for (const split of SPLITS) {
    const { data: s, error: sErr } = await supabase.from('workout_splits')
      .insert({ name: split.name, days_per_week: split.days_per_week, goal: 'general', level: 'intermediate',
        description: `${split.days_per_week}-day ${split.name} split.` }).select('id').single();
    if (sErr) throw sErr;
    const days = split.labels.map((label, i) => ({
      split_id: s.id, day_number: i + 1, label, muscle_groups: MUSCLE_GROUPS[baseLabel(label)] ?? [],
    }));
    const { error: dErr } = await supabase.from('workout_days').insert(days);
    if (dErr) throw dErr;
  }

  const { count: exCount } = await supabase.from('exercises').select('*', { count: 'exact', head: true });
  const { count: splitCount } = await supabase.from('workout_splits').select('*', { count: 'exact', head: true });
  const { count: dayCount } = await supabase.from('workout_days').select('*', { count: 'exact', head: true });
  console.log(`seeded: exercises=${exCount} splits=${splitCount} days=${dayCount}`);
}

main().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
