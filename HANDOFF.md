# Session Handoff — 2026-07-05

> Read me first when resuming on another device. This captures everything done in
> the orchestrator-loop session (commit `f5abe93`, merged to `master`, pushed).
> Companion docs: `QA_REPORT.md` (criteria evidence), `DECISIONS.md` (why),
> `GHAZEENY_STATE.json` (machine state, 24 loop criteria).

## TL;DR

The `/loop ghazeeny_claude_code_loop.md` orchestrator ran to completion of all
autonomously-verifiable work: **20/24 criteria PASS, 0 failures**. The core goal —
fixing incoherent meal suggestions — is **solved, deployed to production, and
smoke-tested live**. The remaining 4 criteria are code-complete and only need a
device run (`npx expo start`).

## What is LIVE in production right now

| Thing | State |
|---|---|
| Supabase project `phimckbypvliyfaohkbu` | ACTIVE (was paused; restored this session) |
| Migration `0008_foods_workouts.sql` | Applied — foods + FTS(EN/AR), workout tables, `personal_records` + auto-PR trigger, full RLS |
| `foods` table | **923 rows** seeded (OFF + 50 curated staples; 622 full-macro, 791 branded) |
| Workout catalog | 32 exercises, 6 splits, 27 days seeded |
| `generate-meal-plan` edge function | **v8 deployed + live-verified**: real JWT → 7-day plan in ~33s, **0.0% calorie deviation**, coherent Egyptian meals |

## The meal-quality fix (core of the session)

1. **Prompt overhaul** — 6-constraint architecture in
   `supabase/functions/generate-meal-plan/index.ts`: coherence self-gate
   ("would a real Egyptian eat this?"), meal timing, branded specificity
   (زبادي جهينة not "زبادي"), portion realism, ±5% macro rule, 3 corrective retries.
2. **Deterministic scaler** — `utils/mealScaler.ts` (jest-tested) + Deno mirror
   `supabase/functions/_shared/mealScaler.ts`: after generation, scales each day's
   meals (calories, macros, portion grams) to hit the target. **Guarantees ±5%
   with any model.**
3. **Model decision (user-approved)** — Claude **Haiku 4.5** primary for meal-gen
   (`preferClaude: true` in `chatWithFallback`), Groq llama-3.3-70b fallback.
   QA bake-off: Haiku 10/10 coherent + 10/10 ±5% + 10/10 branded; llama 5/10;
   user's Gemini key had `limit:0` quota (non-standard `AQ.Ab8` prefix — a proper
   `AIza…` AI-Studio key would enable a free high-quality path later).
   Cost ≈ $0.03/weekly plan. `ANTHROPIC_API_KEY` is set in Supabase fn secrets
   (proven: the live smoke test got a Claude answer).
4. **Two runtime bugs found & fixed during deploy** — Claude wraps JSON in
   ```json fences → `stripJsonFences()` in `_shared/llm.ts`;
   `maxTokens: 4000` truncated the Arabic 7-day plan → raised to **8000**.

## Workout engine + tracking (built this session)

- `utils/workoutSplit.ts` — split engine, 2–7 days × 5 goals × 3 levels;
  **90-combo matrix jest-tested**.
- `utils/workoutSession.ts` — pure immutable ≤2-tap session model (quick-start =
  1 action, log set ≤2, auto-advance, add/skip, client PR mirror, est-1RM
  progress series, weekly volume). 11 tests.
- `hooks/useWorkout.ts` — loads the 4-day Upper/Lower split from the seeded DB,
  rotates day by session count, starts sessions, logs sets (PR trigger fires
  server-side), finishes sessions.
- **Screens** (Nile Green tokens, existing Screen/Card/Button components):
  - Home (`app/(tabs)/index.tsx`): "Start Today's Workout" card → 1 tap to session.
  - `app/workout/session.tsx`: big exercise display, pre-filled weight/reps,
    "✓ Done" logs in one tap, rest countdown, add-set / skip, progress bar,
    completion screen.
  - `app/workout/progress.tsx`: per-exercise strength line chart (est-1RM),
    weekly volume by muscle, 14-day activity calendar.
  - `app/workout/_layout.tsx` + registered in root `app/_layout.tsx`.

## Verification status

- `npx tsc --noEmit` → **0 errors** (re-verified just before push).
- `npx jest` → **11 suites / 80 tests green** (44 tests added this session).
- Live integration (`scripts/integration_check.mjs`) → 7/7 incl. RLS anon-block.
- PR trigger verified end-to-end (`scripts/verify_pr.mjs`).
- Deployed function verified (`scripts/verify_deploy.mjs`) — re-runnable any time
  (creates + deletes a throwaway user; costs one Claude call).

## What remains (needs a device — do this on the new machine)

1. `npx expo start` → scan with Expo Go.
2. Tap **Start Today's Workout** on Home → confirm active session (≤2 taps),
   log sets with ✓ Done, check rest timer + auto-advance + completion screen.
3. Open **workout/progress** after logging → charts + calendar render.
4. Generate a meal plan from the Plan tab → confirm the new coherent, branded,
   exactly-on-target plans.
5. That closes the last 4 criteria in `GHAZEENY_STATE.json`
   (`TRACKING_QUICKSTART`, `TRACKING_LOG_SET`, `TRACKING_PROGRESS`,
   `BUILD_SUCCEEDS`) — flip them to PASS once seen working.

Known minor caveat: `router.push('/workout/session' as Href)` uses an `as Href`
cast because expo-router's generated route types hadn't regenerated in the
headless environment; after running `expo start` once, the casts can be removed.

## Repo hygiene notes

- Committed: all source, `supabase/migrations/0008`, `scripts/*` (fetch/clean/
  seed/QA/verify), `egyptian_foods_clean.json` (the seed source of truth),
  loop docs (`QA_REPORT.md`, `DECISIONS.md`, `GHAZEENY_STATE.json`,
  `PLUGIN_INVENTORY.md`, `SKILLS_MANIFEST.txt`, `SCRAPE_REPORT.md`).
- Gitignored (regenerable): `egyptian_foods_raw.json`, meal QA report JSONs,
  `scrape_errors.log`. Secrets stay in `.env` (gitignored; `.env.example` updated
  with `GEMINI_API_KEY` placeholder). **You must copy `.env` to the new device
  manually — it is not in git.**
- Branches: `master` and `feat/egyptian-foods-workout-tracking` both pushed to
  `origin`, identical content.
