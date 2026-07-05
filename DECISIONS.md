# Ghazeeny Loop — Key Decisions

## D1. Data source: Open Food Facts API, not commercial-site scraping
The spec listed scraping Talabat / Carrefour / Spinneys / Rabbit etc. Those are
bot-protected SPAs and scraping them violates their ToS. Instead used the **Open
Food Facts public API** (`countries_tags=en:egypt` + per-brand queries) — zero-cost,
legitimate, real branded Egyptian products with per-100g macros. Result: 885 raw →
923 clean (622 full-macro, 791 branded).

## D2. Curated Egyptian staples supplement
OFF is packaged goods; the meal generator's backbone (ful, koshari, molokhia,
mahshi, hawawshi, kofta…) is traditional cooked food OFF lacks. Authored 50 staples
with hand-verified reference macros (`scripts/egyptian_staples.json`), merged first
so they win dedup.

## D3. Stack adaptation (spec assumed Node/Prisma web app)
This is **Expo (React Native) + Supabase Postgres + jest**. Re-mapped:
- DB = Supabase migrations (`.sql` files, applied via SQL editor / MCP), not Prisma.
- Tests = jest; `tsc --noEmit` for types. No `lint`/`build`/`test:e2e`/`test:integration`
  scripts exist — mapped to jest, tsc, and (build proxy) `expo export`.

## D4. Tap-count guarantees live in a pure interaction module
No RN component-testing library is installed. Rather than add one, the ≤2-tap
tracking flow is modelled as discrete actions in `utils/workoutSession.ts`, so
"≤2 taps" is provable as "≤2 actions to reach state X" in jest. RN screens stay thin.

## D5. Meal model NOT switched to a bigger LLM
The spec said escalate to a larger model if coherence fails QA after 3 iterations.
Coherence QA requires the deployed function + LLM key (currently unavailable in the
loop env), so no escalation was triggered. The overhauled prompt already enforces a
"would a real Egyptian eat this?" self-gate + ±5% macros + 3 retries; revisit model
choice only if live QA fails.

## D7. Meal-quality QA blocked by Groq free-tier rate limits + LLM precision
Ran a live 10-profile harness (`scripts/meal_qa.mjs`) using the real overhauled
prompt against Groq `llama-3.3-70b`. Findings:
- **Rate limit:** free tier = 12,000 tokens/min. Generation (~5k) + 2 retries +
  judge (~3k) per plan blows the TPM after ~1 plan/min. 4/10 plans errored (429)
  even with backoff. A full 10-plan × retry × judge run is infeasible on free tier.
- **Quality (of the 6 that ran):** Egyptian-grounded, balanced. 3/6 within ±5%
  calories (best 1.8%); 3/6 at 11–13% — the 70B model doesn't reliably hit ±5%
  even with corrective retries. Coherence judge flagged 3/6, but it is **too strict**
  (mis-flags valid single-item snacks and eggs+cheese+bread breakfasts).
- **Recommended fixes (user decision):**
  1. **Deterministic portion-scaler** — after generation, scale portions so the day
     sum hits target exactly. Removes reliance on LLM numeric precision. Best fix.
  2. **Switch meal-gen to Claude** (ANTHROPIC_API_KEY present) — higher quality +
     avoids Groq TPM, but costs money (breaks zero-cost) and needs its own limits.
  3. **Paid Groq tier** — raises TPM, enables full runs. Costs money.
  4. **Tune the coherence judge** to stop mis-flagging valid snacks, then re-run a
     smaller sample that respects the rate limit.
- **RESOLUTION:** The judge was fixed (snacks allowed). A deterministic portion-scaler
  (`utils/mealScaler.ts`, mirrored in `_shared/mealScaler.ts`) now guarantees ±5%
  calories with ANY model. On model quality: free Groq llama-3.3-70b scored 5/10
  coherence; the user's Gemini key had `limit:0` free-tier quota (non-standard
  `AQ.Ab8` prefix); **Claude Haiku 4.5 scored 10/10 coherent + 10/10 within ±5% +
  10/10 branded**. Per user decision, `generate-meal-plan` now uses Claude Haiku 4.5
  as primary (`preferClaude`) with Groq as fallback. Cost ≈ $0.03 per weekly plan.
  To go live: set `ANTHROPIC_API_KEY` in Supabase Edge Function secrets + deploy.
- **DEPLOYED + VERIFIED:** `generate-meal-plan` deployed (v8) and smoke-tested live
  (`scripts/verify_deploy.mjs`): a real user JWT → 7-day plan in ~33s, **0.0% calorie
  deviation**, coherent Egyptian meals. Two runtime bugs found & fixed during deploy:
  (a) Claude wraps JSON in ```json fences → added `stripJsonFences` in `chatWithFallback`;
  (b) `maxTokens: 4000` truncated the Arabic 7-day plan → raised to 8000.

## D6. No live production mutations without user action
`restore_project` on the paused Supabase project was denied by the permission
classifier (mutating managed infra). All DB work is staged as an additive migration
file; nothing was applied to production. Migrations/seed/search verification wait on
the user restoring the project.
