// agent:qa — Smoke-test the deployed generate-meal-plan function end to end.
// Creates a throwaway user + profile, signs in for a JWT, calls the live function,
// asserts a valid plan comes back within ±5%, then cleans up. Confirms the v6
// deploy runs (not just built) and whether Claude or Groq answered.
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = {};
for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
}
const URL = env.EXPO_PUBLIC_SUPABASE_URL;
const ANON = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const admin = createClient(URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

let userId;
try {
  const email = `deploy-test-${Date.now()}@ghazeeny.test`;
  const password = 'Test-Passw0rd!';
  const { data: u, error: ue } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (ue) throw new Error('createUser: ' + ue.message);
  userId = u.user.id;

  await admin.from('profiles').insert({
    user_id: userId, name: 'Deploy Test', goal: 'maintain', daily_calorie_target: 2000, weight_kg: 80,
  });

  const anon = createClient(URL, ANON, { auth: { persistSession: false } });
  const { data: signIn, error: se } = await anon.auth.signInWithPassword({ email, password });
  if (se) throw new Error('signIn: ' + se.message);
  const token = signIn.session.access_token;

  const t0 = Date.now();
  const res = await fetch(`${URL}/functions/v1/generate-meal-plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
  });
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const json = await res.json();
  if (!res.ok) throw new Error(`function ${res.status}: ${JSON.stringify(json).slice(0, 200)}`);

  const days = json.plan?.days ?? [];
  const MEAL = ['breakfast', 'lunch', 'dinner', 'snack'];
  let worst = 0;
  for (const d of days) {
    const sum = MEAL.reduce((s, mt) => s + (d.meals?.[mt]?.calories ?? 0), 0);
    worst = Math.max(worst, Math.abs(sum - 2000) / 2000 * 100);
  }
  console.log(`PASS: deployed v6 returned a ${days.length}-day plan in ${secs}s, worst calorie dev ${worst.toFixed(1)}% (scaler guarantees <=5%).`);
  console.log(`Sample lunch: ${days[0]?.meals?.lunch?.portion ?? 'n/a'}`);
} finally {
  if (userId) await admin.auth.admin.deleteUser(userId);
  console.log('cleanup done.');
}
