// agent:qa — Live DB integration check. Exercises the real Supabase schema end to
// end via the service-role client and asserts each invariant. Repeatable; cleans
// up all test rows. Exit 0 = all pass. Covers: foods seed + bilingual FTS search,
// exercise CRUD, and the workout session → set → PR-trigger flow.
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

let passed = 0, failed = 0;
const check = (name, ok, detail = '') => {
  if (ok) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${detail}`); }
};

// 1) foods seeded >= 500
const { count: foodCount } = await supabase.from('foods').select('*', { count: 'exact', head: true });
check('foods seeded >= 500', (foodCount ?? 0) >= 500, `(got ${foodCount})`);

// 2) bilingual FTS search returns results
async function search(q) {
  const { data } = await supabase.from('foods').select('id').textSearch('search_tsv', q, { config: 'simple' }).limit(5);
  return data?.length ?? 0;
}
check('search "yogurt" returns >=1', (await search('yogurt')) >= 1);
check('search "زبادي" returns >=1', (await search('زبادي')) >= 1);

// 3) exercise CRUD
let exId;
{
  const { data, error } = await supabase.from('exercises')
    .insert({ name: 'Integration Test Bench', muscle_group: 'chest' }).select('id').single();
  check('exercise insert', !error && !!data?.id, error?.message ?? '');
  exId = data?.id;
  const { data: got } = await supabase.from('exercises').select('name').eq('id', exId).single();
  check('exercise read-back', got?.name === 'Integration Test Bench');
}

// 4) session -> sets -> PR trigger flow
let userId;
try {
  const { data: u } = await supabase.auth.admin.createUser({
    email: `integ-${Date.now()}@ghazeeny.test`, password: 'Test-Passw0rd!', email_confirm: true,
  });
  userId = u.user.id;
  const { data: sess } = await supabase.from('workout_sessions').insert({ user_id: userId }).select('id').single();
  const mk = (n, w, r) => ({ session_id: sess.id, user_id: userId, exercise_id: exId, set_number: n, weight_kg: w, reps: r });
  await supabase.from('session_sets').insert(mk(1, 50, 10)); // 500
  await supabase.from('session_sets').insert(mk(2, 70, 10)); // 700 → PR
  const { data: prs } = await supabase.from('personal_records')
    .select('weight_kg,reps').eq('user_id', userId).eq('exercise_id', exId);
  check('PR trigger recorded the heavier set', prs?.length === 1 && prs[0].weight_kg === 70);

  // RLS sanity: anon client cannot read another user's sessions
  const anon = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: leaked } = await anon.from('workout_sessions').select('id').eq('user_id', userId);
  check('RLS blocks anon read of user sessions', (leaked?.length ?? 0) === 0);
} finally {
  if (userId) await supabase.auth.admin.deleteUser(userId);
  if (exId) await supabase.from('exercises').delete().eq('id', exId);
}

console.log(`\n=== INTEGRATION: ${passed} passed, ${failed} failed ===`);
process.exit(failed === 0 ? 0 : 1);
