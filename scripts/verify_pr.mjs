// agent:qa — End-to-end verification of the trg_detect_pr trigger on live infra.
// Creates a throwaway auth user, inserts a light then a heavy set, asserts a
// personal_records row appears with the heavier effort, then deletes the user
// (FK on delete cascade removes the session, sets, and PR). No test pollution.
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

const fail = (msg) => { console.error('FAIL:', msg); process.exit(1); };
let userId, exerciseId;

try {
  const { data: u, error: ue } = await supabase.auth.admin.createUser({
    email: `pr-test-${Date.now()}@ghazeeny.test`,
    password: 'Test-Passw0rd!',
    email_confirm: true,
  });
  if (ue) fail('createUser: ' + ue.message);
  userId = u.user.id;

  const { data: ex, error: exe } = await supabase
    .from('exercises')
    .insert({ name: 'PR Test Squat', muscle_group: 'quads', equipment: 'barbell' })
    .select('id')
    .single();
  if (exe) fail('insert exercise: ' + exe.message);
  exerciseId = ex.id;

  const { data: sess, error: se } = await supabase
    .from('workout_sessions')
    .insert({ user_id: userId })
    .select('id')
    .single();
  if (se) fail('insert session: ' + se.message);

  // Light set first, then a heavier one that should become the PR.
  const mkSet = (setNumber, weight, reps) => ({
    session_id: sess.id, user_id: userId, exercise_id: exerciseId,
    set_number: setNumber, weight_kg: weight, reps,
  });
  const { error: s1 } = await supabase.from('session_sets').insert(mkSet(1, 60, 8)); // 480
  if (s1) fail('insert set1: ' + s1.message);
  const { error: s2 } = await supabase.from('session_sets').insert(mkSet(2, 80, 8)); // 640 → PR
  if (s2) fail('insert set2: ' + s2.message);

  const { data: prs, error: pe } = await supabase
    .from('personal_records')
    .select('weight_kg, reps')
    .eq('user_id', userId)
    .eq('exercise_id', exerciseId);
  if (pe) fail('select PR: ' + pe.message);

  if (prs.length !== 1) fail(`expected 1 PR row, got ${prs.length}`);
  if (prs[0].weight_kg !== 80 || prs[0].reps !== 8) fail(`PR should be 80kg×8, got ${prs[0].weight_kg}×${prs[0].reps}`);
  console.log('PASS: trg_detect_pr recorded 80kg×8 as the PR (beat 60kg×8).');
} finally {
  if (userId) await supabase.auth.admin.deleteUser(userId); // cascades cleanup
  if (exerciseId) await supabase.from('exercises').delete().eq('id', exerciseId);
  console.log('cleanup done.');
}
