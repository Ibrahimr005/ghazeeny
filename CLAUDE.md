# Ghazeeny

Egyptian nutritionist mobile app. React Native + Expo managed workflow, Supabase backend, Groq AI chat.

## Dev Commands

```bash
npx expo start          # start dev server (scan QR with Expo Go)
npx expo start --ios    # iOS simulator
npx expo start --android
npm run typecheck       # tsc --noEmit
```

## Stack

| Layer | Choice |
|---|---|
| Mobile | React Native 0.81 + Expo 54 (managed, `newArchEnabled: false`) |
| Routing | Expo Router (file-based) |
| Styling | NativeWind 4 + Tailwind 3 |
| Auth + DB | Supabase (free tier) |
| AI | Groq API via Supabase Edge Functions |
| Storage | AsyncStorage (session), expo-secure-store |
| Fonts | Cairo (Google Fonts via `@expo-google-fonts/cairo`) |

## Project Structure

```
app/
  _layout.tsx           # root layout, auth gate
  (auth)/               # login, register
  (tabs)/               # home, plan, progress, chat, profile
  onboarding/           # first-run onboarding flow
components/             # shared UI components
constants/colors.ts     # design tokens (Colors, Spacing, Radius, Shadow, Type)
hooks/                  # useAuth, useChat, useMealPlan, useProfile, useProgress
services/               # supabase.ts, api.ts, storage.ts, types.ts
utils/                  # arabic.ts, egyptianFoods.ts, greeting.ts, nutrition.ts
supabase/
  functions/            # Edge Functions (Deno): ai-chat, generate-meal-plan, parse-food-log, swap-meal
  migrations/           # 0001_init.sql — run in Supabase SQL editor
```

## Design Tokens

Always import from `@/constants/colors`, never hardcode values.

```ts
Colors.primary       // #00C896  (green)
Colors.ink           // #0F172A  (dark text)
Colors.background    // #F8FAFB
Colors.surface       // #FFFFFF
Spacing.screenX      // 20       (horizontal screen padding)
Type.h2              // { fontSize: 22, fontWeight: '600', lineHeight: 28 }
```

## Bilingual Chat (Arabic/English)

- The **chat screen is the only bilingual surface** — all other UI stays English.
- Detect language per message; align bubbles RTL for Arabic responses.
- The AI system prompt lives in `supabase/functions/ai-chat/index.ts` — it responds in Egyptian Arabic (عامية مصرية) when the user writes Arabic, English otherwise.
- Egyptian foods are central: فول، طعمية، كشري، ملوخية، أرز بلدي. Use `utils/egyptianFoods.ts` for food references.

## Database Schema (Supabase)

Tables: `profiles`, `weekly_checkins`, `meal_plans`, `food_logs`, `chat_history`, `user_memory`

All tables have RLS enabled — every row is scoped to `auth.uid() = user_id`. Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor to initialise.

## Edge Functions

Located in `supabase/functions/`. They run on Deno.

| Function | Purpose |
|---|---|
| `ai-chat` | Main nutritionist chat with memory extraction |
| `generate-meal-plan` | Weekly meal plan generation |
| `parse-food-log` | Natural-language food logging |
| `swap-meal` | Swap a single meal in the current plan |

Shared helpers: `_shared/auth.ts`, `_shared/cors.ts`, `_shared/llm.ts`

Deploy: `supabase functions deploy <name>` (requires Supabase CLI).

## Environment Variables

Required in `.env` (gitignored):

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
GROQ_API_KEY=          # used by Edge Functions (set in Supabase dashboard secrets)
SUPABASE_SERVICE_ROLE_KEY=  # used by Edge Functions only
ANTHROPIC_API_KEY=     # fallback LLM in _shared/llm.ts
```

`EXPO_PUBLIC_*` variables are bundled into the app. Everything else is server-side only.

## Key Constraints

- **Zero-cost MVP** — stay within Supabase free tier and Groq free API. No paid services.
- **Expo managed workflow** — no bare/ejected native code. All native modules must be available in Expo Go or via EAS.
- **No new architecture** — `newArchEnabled: false` for Expo Go compatibility.
- When adding dependencies, verify they work with Expo managed workflow before installing.

## Conventions

- Immutable state updates (spread, never mutate in-place).
- No `any` — use `unknown` and narrow, or proper types from `services/types.ts`.
- No `console.log` in committed code.
- Components: props interface named `<ComponentName>Props`, no `React.FC`.
- New screens default to LTR English layout.
- Design every new screen using `ui-ux-pro-max --design-system -p "Ghazeeny" -s react-native` before implementing.
