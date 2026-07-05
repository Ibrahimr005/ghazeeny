// agent:meal-llm + agent:qa — Live meal-plan quality harness.
// Extracts the REAL overhauled SYSTEM prompt from the edge function, generates
// plans across diverse profiles via Groq, then:
//   • LLM-judges culinary coherence (MEAL_COHERENCE_9of10)
//   • checks each day's calories are within ±5% of target (MACRO_DEVIATION_5PCT)
//   • checks branded Egyptian products appear (BRANDED_PRODUCTS)
// Writes meal_prompt_test_results.json, meal_coherence_report.json,
// macro_deviation_report.json. LLM calls happen here, not in the agent context.
import { readFileSync, writeFileSync } from 'node:fs';

const env = {};
for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
}
const GROQ_KEY = env.GROQ_API_KEY;
const GEMINI_KEY = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
const ANTHROPIC_KEY = env.ANTHROPIC_API_KEY;
// Provider: 'anthropic' (Claude), 'gemini' (2.5 Flash), or 'groq'.
const PROVIDER = process.env.QA_PROVIDER || 'gemini';
const DEFAULT_MODEL = { anthropic: 'claude-haiku-4-5-20251001', gemini: 'gemini-2.5-flash', groq: 'llama-3.3-70b-versatile' };
const MODEL = process.env.QA_MODEL || DEFAULT_MODEL[PROVIDER];
if (PROVIDER === 'anthropic' && !ANTHROPIC_KEY) { console.error('ANTHROPIC_API_KEY missing'); process.exit(1); }
if (PROVIDER === 'gemini' && !GEMINI_KEY) { console.error('GEMINI_API_KEY missing'); process.exit(1); }
if (PROVIDER === 'groq' && !GROQ_KEY) { console.error('GROQ_API_KEY missing'); process.exit(1); }

// Pull the actual SYSTEM prompt out of the edge function so QA tests the real thing.
const fnSrc = readFileSync('supabase/functions/generate-meal-plan/index.ts', 'utf8');
const sysMatch = fnSrc.match(/const SYSTEM = `([\s\S]*?)`;/);
if (!sysMatch) { console.error('Could not extract SYSTEM prompt'); process.exit(1); }
const SYSTEM = sysMatch[1];

const BRANDS = ['جهينة', 'المراعي', 'دومتي', 'بيتي', 'لمار', 'جرين لاند', 'المراعى', 'السويسي', 'بنده', 'اميركانا', 'فارايلو', 'حلواني'];
const MEAL_TIMES = ['breakfast', 'lunch', 'dinner', 'snack'];

// Gemini free tier is RPM-bound; 7.5s (~8/min) stays safely under the 10-15 RPM
// limits of 2.0/2.5-flash. Groq is TPM-bound (12k/min).
const THROTTLE_MS = PROVIDER === 'anthropic' ? 1000 : PROVIDER === 'gemini' ? 7500 : 16000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function groq(messages, { jsonMode = false, maxTokens = 3200, temperature } = {}) {
  // Retry on 429 with the server-suggested wait, then throttle before returning.
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_KEY}` },
      body: JSON.stringify({
        model: MODEL, messages, max_tokens: maxTokens,
        ...(temperature !== undefined ? { temperature } : {}),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
    if (r.status === 429) {
      const body = await r.text();
      const wait = Number(body.match(/try again in ([\d.]+)s/)?.[1] ?? 20) + 2;
      process.stdout.write(`  429, waiting ${wait.toFixed(1)}s\n`);
      await sleep(wait * 1000);
      continue;
    }
    if (!r.ok) throw new Error(`Groq ${r.status}: ${await r.text()}`);
    const j = await r.json();
    await sleep(THROTTLE_MS);
    return j.choices?.[0]?.message?.content ?? '';
  }
  throw new Error('Groq 429 after 4 attempts');
}

// Gemini 2.5 Flash. thinkingBudget:0 disables the reasoning phase so output tokens
// go entirely to the JSON answer. Maps chat messages → systemInstruction + contents.
async function gemini(messages, { jsonMode = false, maxTokens = 4096, temperature } = {}) {
  const system = messages.find((m) => m.role === 'system')?.content;
  const contents = messages.filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  const body = {
    contents,
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    generationConfig: {
      maxOutputTokens: maxTokens,
      // thinkingConfig is a 2.5-family feature; older models reject it.
      ...(MODEL.includes('2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      ...(temperature !== undefined ? { temperature } : {}),
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };
  for (let attempt = 1; attempt <= 6; attempt++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_KEY}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    // 429 (rate) and 5xx (transient "high demand") are retryable with backoff.
    if (r.status === 429 || r.status >= 500) {
      const wait = 6000 * attempt;
      process.stdout.write(`  gemini ${r.status}, retry ${attempt}/6 in ${wait / 1000}s\n`);
      await sleep(wait);
      continue;
    }
    if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    await sleep(THROTTLE_MS);
    return j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';
  }
  throw new Error('Gemini retryable-error limit reached');
}

// Anthropic Claude. No strict JSON mode — append a JSON-only instruction to the
// system prompt; callers strip any stray code fences before JSON.parse.
async function anthropic(messages, { jsonMode = false, maxTokens = 5000, temperature } = {}) {
  let system = messages.find((m) => m.role === 'system')?.content;
  if (jsonMode) system = `${system ? system + '\n\n' : ''}Respond with a single valid JSON object only. No prose, no markdown fences.`;
  const conv = messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role, content: m.content }));
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODEL, max_tokens: maxTokens, ...(system ? { system } : {}),
        ...(temperature !== undefined ? { temperature } : {}), messages: conv,
      }),
    });
    if (r.status === 429 || r.status >= 500) { const w = 5000 * attempt; process.stdout.write(`  claude ${r.status}, retry ${attempt}/4 in ${w / 1000}s\n`); await sleep(w); continue; }
    if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    await sleep(THROTTLE_MS);
    return j.content?.map((c) => c.text ?? '').join('') ?? '';
  }
  throw new Error('Claude retryable-error limit reached');
}

const llm = (messages, opts) =>
  PROVIDER === 'anthropic' ? anthropic(messages, opts)
  : PROVIDER === 'gemini' ? gemini(messages, opts)
  : groq(messages, opts);

// Strip ```json fences / stray prose and parse the first JSON object.
function safeParse(text) {
  let t = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  return JSON.parse(t);
}

const PROFILES = [
  { target: 1600, goal: 'lose', loved: 'فراخ, أرز', hated: 'كبدة' },
  { target: 1800, goal: 'lose', loved: 'فول, بيض', hated: '' },
  { target: 2000, goal: 'maintain', loved: 'سمك', hated: 'بامية' },
  { target: 2200, goal: 'maintain', loved: 'كشري', hated: '' },
  { target: 2500, goal: 'gain', loved: 'لحمة, مكرونة', hated: '' },
  { target: 2800, goal: 'gain', loved: 'فراخ, أرز', hated: 'سمك' },
  { target: 1500, goal: 'lose', loved: 'زبادي, سلطة', hated: 'مكرونة' },
  { target: 2100, goal: 'maintain', loved: 'ملوخية', hated: '' },
  { target: 2400, goal: 'gain', loved: 'كفتة', hated: '' },
  { target: 1900, goal: 'lose', loved: 'طعمية', hated: 'لحمة' },
];

function buildUserMsg(p) {
  return `Generate a 7-day Egyptian meal plan for me.
- Daily calorie target: ${p.target} kcal — EACH day's four meals MUST sum to within ±5% of this.
- Goal: ${p.goal}
- Foods I love: ${p.loved || 'no preference'}
- Foods I avoid: ${p.hated || 'none'}
Every meal must be a realistic, balanced Egyptian plate with concrete gram/count portions.`;
}

const sumDay = (d) => MEAL_TIMES.reduce((s, mt) => s + (d?.meals?.[mt]?.calories ?? 0), 0);

function normalize(plan) {
  if (Array.isArray(plan.days)) plan.days = plan.days.map((d) => ({ ...d, total_calories: sumDay(d) }));
  return plan;
}

function calorieIssues(plan, target) {
  const lo = target * 0.95, hi = target * 1.05;
  const issues = [];
  for (const d of plan.days ?? []) {
    const t = sumDay(d);
    if (t < lo || t > hi) issues.push(`${d.day}: meals sum to ${t} kcal but must be ${Math.round(lo)}-${Math.round(hi)}.`);
  }
  return issues;
}

// Single-shot generation — the deterministic scaler (utils/mealScaler.ts, wired
// into the edge function) now owns ±5% calorie accuracy, so QA no longer needs the
// corrective retry loop. This tests raw prompt COHERENCE + branding, ~2 calls/plan.
async function generatePlan(p) {
  const plan = normalize(safeParse(await llm(
    [{ role: 'system', content: SYSTEM }, { role: 'user', content: buildUserMsg(p) }],
    { jsonMode: true, maxTokens: 6000, temperature: 0.4 },
  )));
  return plan;
}

async function judgeCoherence(plan) {
  const judgePrompt = `You are an Egyptian nutritionist reviewing a meal plan (JSON). Judge realism, NOT strictness.
RULES:
- Snacks (وجبة خفيفة) are ALLOWED to be a single simple item — fruit, yogurt, nuts, a small sandwich. Do NOT flag a snack for being one item.
- A breakfast of eggs + cheese + bread, or ful + bread, is a NORMAL Egyptian breakfast — do NOT flag it.
- Only flag a meal if it is genuinely wrong: a MAIN meal (lunch/dinner) that is a single lonely ingredient, a non-Egyptian/odd food, or a food clearly wrong for its time slot.
Respond JSON only: {"coherent": boolean, "incoherent_meals": ["day/slot: reason", ...]}. "coherent" is true if the WHOLE week is realistic.\n\nPLAN:\n${JSON.stringify(plan.days?.slice(0, 7) ?? plan)}`;
  const text = await llm([{ role: 'user', content: judgePrompt }], { jsonMode: true, maxTokens: 1500, temperature: 0 });
  try { return safeParse(text); } catch { return { coherent: false, incoherent_meals: ['judge parse error'] }; }
}

function calorieDeviation(plan, target) {
  const lo = target * 0.95, hi = target * 1.05;
  let worst = 0, offDays = 0;
  for (const d of plan.days ?? []) {
    const t = sumDay(d);
    const dev = Math.abs(t - target) / target * 100;
    worst = Math.max(worst, dev);
    if (t < lo || t > hi) offDays += 1;
  }
  return { worst: Math.round(worst * 10) / 10, offDays };
}

function brandedCount(plan) {
  const blob = JSON.stringify(plan);
  return BRANDS.filter((b) => blob.includes(b)).length;
}

const coherenceResults = [];
const deviationResults = [];
let brandedPlans = 0;

for (let i = 0; i < PROFILES.length; i++) {
  const p = PROFILES[i];
  try {
    const plan = await generatePlan(p);
    if (Array.isArray(plan.days)) plan.days = plan.days.map((d) => ({ ...d, total_calories: sumDay(d) }));
    const judge = await judgeCoherence(plan);
    const dev = calorieDeviation(plan, p.target);
    const brands = brandedCount(plan);
    if (brands > 0) brandedPlans += 1;
    coherenceResults.push({ profile: i + 1, target: p.target, coherent: judge.coherent === true, issues: judge.incoherent_meals ?? [] });
    deviationResults.push({ profile: i + 1, target: p.target, worstDeviationPct: dev.worst, offTargetDays: dev.offDays, brands });
    process.stdout.write(`profile ${i + 1}/${PROFILES.length}: coherent=${judge.coherent} worstDev=${dev.worst}% brands=${brands}\n`);
  } catch (e) {
    coherenceResults.push({ profile: i + 1, target: p.target, coherent: false, issues: ['generation error: ' + e.message] });
    deviationResults.push({ profile: i + 1, target: p.target, worstDeviationPct: 999, offTargetDays: 7, brands: 0 });
    process.stdout.write(`profile ${i + 1}: ERROR ${e.message}\n`);
  }
}

const coherentPlans = coherenceResults.filter((r) => r.coherent).length;
const allWithin5 = deviationResults.filter((r) => r.worstDeviationPct <= 5).length;

writeFileSync('meal_coherence_report.json', JSON.stringify({
  coherent_plans: coherentPlans, total: PROFILES.length,
  branded_items_pass: brandedPlans >= 8, branded_plans: brandedPlans,
  results: coherenceResults,
}, null, 2));

writeFileSync('macro_deviation_report.json', JSON.stringify({
  all_pass: allWithin5 >= 9, plans_within_5pct: allWithin5, total: PROFILES.length,
  results: deviationResults,
}, null, 2));

writeFileSync('meal_prompt_test_results.json', JSON.stringify({
  pass: coherenceResults.slice(0, 3).every((r) => r.coherent),
  sample: coherenceResults.slice(0, 3),
}, null, 2));

console.log(`\n=== SUMMARY ===`);
console.log(`Coherent: ${coherentPlans}/${PROFILES.length} (need >=9)`);
console.log(`Within ±5% calories: ${allWithin5}/${PROFILES.length} (need >=9)`);
console.log(`Branded plans: ${brandedPlans}/${PROFILES.length} (need >=8)`);
