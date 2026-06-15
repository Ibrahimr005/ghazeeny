# Ghazeeny — Complete App Guide

This document explains every part of the app: what it does, how it's structured, how each piece works, and how everything connects. Written for someone who didn't build it.

---

## What is Ghazeeny?

Ghazeeny (غذّيني — "feed me" in Egyptian Arabic) is a personal nutritionist app for Egyptians. You sign up, tell it about yourself, and it gives you:

- A personalised 7-day Egyptian meal plan (فول، طعمية، كشري, etc.)
- A calorie ring you check off as you eat throughout the day
- An AI chat assistant that speaks Egyptian Arabic or English
- Weekly check-ins where you log your weight and measurements
- Progress tracking (weight chart, BMI, distance to goal)

It's free to run — it uses Supabase's free database tier and Groq's free AI API.

---

## How the App is Structured

```
Your Phone
    │
    ├── Expo Go (runs the JavaScript bundle)
    │       │
    │       └── React Native screens & components (this repo)
    │                   │
    │                   └── calls Supabase (cloud database + auth)
    │                               │
    │                               └── Edge Functions (serverless AI code)
    │                                           │
    │                                           └── Groq AI (LLaMA 3.3 70B)
    │                                               (falls back to Claude if Groq fails)
```

---

## Navigation Flow

When you open the app, it goes through this decision tree every time:

```
App opens
    │
    ├── Loading fonts? → show blank screen
    │
    ├── Not logged in? → Login screen
    │
    ├── Logged in, no profile set up? → Onboarding (9 steps)
    │
    └── Logged in, profile exists? → Main tabs (Home / Plan / Progress / Chat / Me)
```

This logic lives in `app/_layout.tsx` inside a component called `AuthGate`. It watches your session and profile state and redirects automatically — you never get stuck on the wrong screen.

---

## Screens

### Login (`app/(auth)/login.tsx`)

Simple email + password form. Calls Supabase Auth's `signInWithPassword`. On success, `AuthGate` detects the new session and redirects automatically — you don't need to navigate anywhere manually.

### Register (`app/(auth)/register.tsx`)

Email + password + confirm password. Supabase sends a confirmation email before the account is fully active. After registering, the user sees "Check your email…" and must confirm before signing in.

### Onboarding (`app/onboarding/index.tsx`)

A 9-step wizard that collects everything needed to personalise the app. Steps:

| Step | What it collects | Input type |
|------|-----------------|------------|
| 0 | Welcome screen | None (just "Next") |
| 1 | Your name | Text input |
| 2 | Age + gender | Slider + two big buttons |
| 3 | Height + weight | Two sliders |
| 4 | Goal (lose / gain / maintain) | Three cards |
| 5 | Target weight | Slider |
| 6 | Activity level | Four cards |
| 7 | Health conditions + favourite foods | Chips + text input |
| 8 | Summary — shows your calculated daily calorie target | Display only |

At step 8, pressing "Let's go" saves everything to the `profiles` table in Supabase and redirects to the main tabs.

**How calories are calculated (step 8):** Uses the Mifflin-St Jeor formula (BMR) multiplied by an activity factor (1.2–1.725), then adds or subtracts 500 kcal depending on your goal. All of this happens in `utils/nutrition.ts → calculateDailyCalories()`.

---

### Home Tab (`app/(tabs)/index.tsx`)

The daily dashboard. What you see:

1. **Greeting** — "Good morning, Ibrahim ☀️" in English, with a rotating Arabic motivational quote below it (changes each day of the month).
2. **Check-in banner** — appears if your last check-in was 7+ days ago. Tapping it goes to Progress.
3. **Calorie ring** — a circular progress indicator showing calories consumed vs. your daily target.
4. **Macro bars** — three bars showing Protein / Carbs / Fat progress vs. targets. Targets are calculated from your goal (e.g., losing weight = higher protein %).
5. **Today's meals** — four meal cards (Breakfast, Lunch, Dinner, Snack) from today's meal plan. Tapping the checkmark marks a meal as eaten (stored locally on the device). Tapping the meal card opens Chat with that meal pre-filled ("حضّرت كشري - رأيك؟").

**How "eaten" works:** When you tick a meal, it's saved to your phone's local storage (`AsyncStorage`) with a key like `ghazeeny:eaten:2026-05-27:breakfast`. It's not synced to the cloud — if you uninstall the app, this resets. This is intentional for MVP simplicity.

If you pull down to refresh, it reloads your profile and meal plan from Supabase.

---

### Plan Tab (`app/(tabs)/plan.tsx`)

Shows your 7-day meal plan. What you see:

- **Day selector** — a horizontal scrollable row of day buttons (Sun–Sat). Defaults to today.
- **Meals for the selected day** — rendered by the `MealPlanDay` component, which shows each meal with its Arabic and English names, calories, and macros. Each meal has a swap button.
- **"✨ New Plan" button** — generates a completely new 7-day plan via the `generate-meal-plan` Edge Function.
- **Previous Plans** — collapsed by default. Shows a list of all your past plans with their start date and calorie target.

**Swapping a meal:** Tapping the swap icon on any meal calls the `swap-meal` Edge Function, which asks the AI to replace just that one meal with something equivalent in calories. The plan updates in place.

---

### Progress Tab (`app/(tabs)/progress.tsx`)

Weekly check-in and body measurement tracking.

- **"Start Check-in" button** — opens `CheckInSheet`, a slide-up form where you enter your current weight plus optional waist, hips, arms measurements and a note.
- **Weight / Waist toggle** — switches the chart between weight and waist circumference.
- **Line chart** — shows your last 7 check-ins plotted over time.
- **Stat cards** — Lost/Gained total, current BMI, kg to goal, weeks active.
- **History list** — all check-ins in reverse order. Each entry shows the AI's reaction in Arabic (generated automatically when you submit a check-in).

**What happens when you submit a check-in:**
1. Saves the row to `weekly_checkins` in Supabase.
2. Sends a summary to the AI chat (`ai-chat` edge function) and saves the AI's response back to `weekly_checkins.ai_reaction`.
3. Automatically triggers `generate-meal-plan` to create a fresh plan based on your new measurements.

---

### Chat Tab (`app/(tabs)/chat.tsx`)

The AI nutritionist chat. This is the most important feature.

- **Welcome message** — personalised Arabic greeting from "Ghazeeny" when you first open it.
- **Quick action chips** — horizontal scrollable buttons: "Log a meal 🍽️", "How am I doing? 📊", "Swap a meal 🔄", "I need motivation 💪". Tapping one pre-fills the text input.
- **Message list** — your conversation history, loaded from Supabase on open (up to 50 messages).
- **Text input + send button** — multiline input. Send button turns green when text is present.

**Language behaviour:** Write in Arabic → the AI responds in Egyptian Arabic (عامية مصرية). Write in English → it responds in English. It understands mixed messages and always sounds like "a warm Egyptian doctor friend".

**Optimistic updates:** When you hit send, your message appears immediately in the list (before the server confirms). The AI's response arrives after 1–3 seconds. If the request fails, an Arabic error message appears instead.

**What the AI knows about you:** Every chat message is sent with your full profile, your last 5 check-ins, your current meal plan, and your food memory (loved/hated foods). The AI references all of this naturally.

---

### Me Tab (`app/(tabs)/profile.tsx`)

Your profile and food preferences.

- **My Info** — name, age, height, goal, activity level (read-only display).
- **Health Conditions** — toggle chips for Diabetes, High BP, High Cholesterol. Changes save immediately.
- **Foods I love / Foods I avoid** — add or remove foods. These are saved to the `user_memory` table and fed to the AI on every chat. Tapping an existing chip removes it.
- **My Stats** — starting weight, current weight, total change, weeks active.
- **Logout** — signs out and returns to login.

---

## Hooks (Data Layer)

Hooks are reusable functions that manage data fetching and state. Every screen uses them instead of calling Supabase directly.

### `useAuth` (`hooks/useAuth.ts`)

Tracks whether you're logged in. Returns `{ session, user, loading }`.

- On mount: fetches the current session from Supabase.
- Subscribes to auth state changes — if you sign out, all screens update automatically.
- Also exports standalone functions: `signIn`, `signUp`, `signOut`.

### `useProfile` (`hooks/useProfile.ts`)

Fetches and manages your profile row from the `profiles` table.

- Returns `{ profile, loading, refresh, upsertProfile }`.
- `upsertProfile(patch)` — pass any subset of profile fields to update. Creates the row if it doesn't exist yet.

### `useChat` (`hooks/useChat.ts`)

Manages the chat message list.

- Loads last 50 messages from `chat_history` on mount.
- `send(text)` — adds your message optimistically to the UI, calls the `ai-chat` edge function, then appends the AI reply.
- On error, shows an Arabic apology message.

### `useMealPlan` (`hooks/useMealPlan.ts`)

Manages your meal plans.

- Fetches the current plan (`is_current = true`) and up to 10 past plans.
- `generate(checkinId?)` — calls the `generate-meal-plan` edge function, then refreshes.
- `generating` boolean — used to show "Generating…" in the UI.

### `useProgress` (`hooks/useProgress.ts`)

Manages weekly check-ins.

- Loads all your check-ins from `weekly_checkins` in chronological order.
- `submit(data)` — inserts a new check-in. Auto-calculates `week_number` as your next week number.
- `lastCheckin` — the most recent check-in (used by Home to decide whether to show the check-in banner).

---

## Services (Infrastructure Layer)

### `services/supabase.ts`

Creates and exports the single Supabase client used everywhere. Configured with `AsyncStorage` as the session store so you stay logged in between app restarts.

### `services/api.ts`

Thin wrappers around the four AI edge functions:

| Function | What it does |
|---|---|
| `aiChat(message)` | Sends a message to the nutritionist AI |
| `generateMealPlan(checkinId?)` | Creates a new 7-day meal plan |
| `swapMeal(planId, day, mealTime)` | Replaces one meal in a plan |
| `parseFoodLog(description)` | Parses a natural-language meal description into nutrients |

### `services/storage.ts`

Manages the "eaten" state for today's meals. Stored locally on the device. Keys look like `ghazeeny:eaten:2026-05-27:lunch`. Not synced to the cloud.

### `services/types.ts`

TypeScript type definitions for every database table:

| Type | Table | Description |
|---|---|---|
| `Profile` | `profiles` | Name, age, height, weight, goal, calorie target |
| `CheckIn` | `weekly_checkins` | Weekly measurements + AI reaction |
| `MealPlan` | `meal_plans` | Full 7-day plan as JSON |
| `FoodLog` | `food_logs` | Individual meal logs |
| `ChatMessage` | `chat_history` | Single chat message |
| `UserMemory` | `user_memory` | Loved/hated foods, health notes |

---

## Edge Functions (AI Backend)

These run on Supabase's servers (Deno runtime), not on the phone. They're the only place where AI API keys are used.

### `ai-chat`

The main nutritionist. Before calling the AI, it fetches your profile, your last 5 check-ins, your current meal plan, your food memory, and your last 50 chat messages (for conversation context). It builds a system prompt from all of this, then calls the AI. After getting a reply, it:
1. Saves both your message and the AI reply to `chat_history`.
2. Asynchronously extracts any food preferences from the conversation and upserts them into `user_memory` (so the AI "remembers" things you mention).

### `generate-meal-plan`

Creates a 7-day Egyptian meal plan. Sends your profile + check-in data to the AI and asks it to output a specific JSON structure. Saves the result to `meal_plans`, marks it `is_current = true`, and marks all previous plans as `is_current = false`.

### `parse-food-log`

Takes a natural language description ("اتغديت كشري تقيل" / "I had a big bowl of koshari") and returns structured nutrition data: name, calories, protein, carbs, fat, meal time.

### `swap-meal`

Takes a plan ID, a day name, and a meal slot. Asks the AI to suggest a replacement meal with similar calories. Updates the plan JSON in the database.

### `_shared/llm.ts` — the AI layer

Used by all edge functions. Has two providers:

- **Groq** (primary) — LLaMA 3.3 70B, fast and free.
- **Claude** (fallback) — used automatically if Groq fails.

`chatWithFallback()` tries Groq first and silently falls back to Claude. You won't notice the difference as a user.

---

## Utilities

### `utils/nutrition.ts`

All calorie and body metric calculations:

- **`calculateDailyCalories()`** — Mifflin-St Jeor BMR × activity factor ± goal delta (±500 kcal).
- **`calculateBMI()`** — weight(kg) / height(m)².
- **`bmiCategory()`** — maps a BMI number to Underweight / Normal / Overweight / Obese.
- **`macroSplit()`** — splits a calorie target into grams of protein/carbs/fat based on your goal.
- **`daysSince()`** — how many days since a given date (used for the 7-day check-in banner).

### `utils/arabic.ts`

Detects whether text is Arabic, which direction to render it, and which language dominates in a mixed message.

### `utils/greeting.ts`

- **`timeBasedGreeting()`** — morning / afternoon / evening / night in English + Arabic based on the hour.
- **`rotatingMotivation()`** — picks one of 5 motivational phrases based on the day of the month.

---

## Components

### Layout

**`Screen`** — wraps every screen. Adds safe-area padding (notch/home indicator), 20px horizontal padding, and the background colour.

**`Card`** — white rounded box with a subtle shadow. Used for grouping related content.

**`FadeIn`** — animates wrapped content from transparent to visible on mount. Makes data loading feel smooth.

**`Skeleton`** — grey placeholder blocks shown while data is loading on the Home screen.

### Forms

**`Button`** — green primary button or outlined secondary button. Shows a loading spinner when `loading={true}`.

**`Input`** — labelled text field. Passes through all standard React Native `TextInput` props.

**`Chip`** — small rounded tag. Turns green when selected. Used for health conditions and food preferences.

### Data Display

**`CalorieRing`** — SVG circle that fills based on calories consumed vs. target. Shows the numbers in the centre.

**`MacroBar`** — vertical bar showing current vs. target for one macro (Protein, Carbs, or Fat).

**`MealCard`** — one meal row on the Home screen. Shows Arabic + English names, calories, and a checkmark toggle.

**`MealPlanDay`** — renders all four meals for a single day on the Plan tab. Each meal has a swap button.

**`WeightChart`** — line chart of weight or waist measurements over time.

**`ChatBubble`** — a single chat message. User messages are right-aligned green bubbles; AI messages are left-aligned white. Arabic text is automatically right-aligned.

**`TypingIndicator`** — three animated dots shown while the AI is responding.

**`EmptyState`** — centred emoji + title + subtitle for when a list is empty.

**`CheckInSheet`** — slide-up modal with sliders for weight, waist, hips, arms, plus a notes field.

---

## Database

Six tables in Supabase. Every table has Row Level Security — each user can only read and write their own rows.

```
auth.users  (managed by Supabase Auth)
    │
    ├── profiles          one row per user — core stats and targets
    ├── weekly_checkins   one row per weekly check-in
    ├── meal_plans        one row per generated plan
    ├── food_logs         one row per logged meal
    ├── chat_history      one row per chat message
    └── user_memory       one row per user — food preferences
```

Run `supabase/migrations/0001_init.sql` once in the Supabase SQL editor to create all tables and security policies.

---

## Design System

All visual values live in `constants/colors.ts`. Never hardcode colours or sizes — always import from there.

| Token | Value | Usage |
|---|---|---|
| `Colors.primary` | `#00C896` | Green — buttons, active states, rings |
| `Colors.primaryDark` | `#00A57B` | Pressed button state |
| `Colors.primaryLight` | `#E6FAF5` | Selected card backgrounds |
| `Colors.background` | `#F8FAFB` | Screen background |
| `Colors.surface` | `#FFFFFF` | Cards, inputs |
| `Colors.ink` | `#0F172A` | Main text |
| `Colors.inkSecondary` | `#475569` | Secondary text, labels |
| `Colors.inkTertiary` | `#94A3B8` | Placeholders, tertiary info |
| `Colors.line` | `#E2E8F0` | Borders, dividers |
| `Colors.danger` | `#EF4444` | Errors, logout |

Font: **Cairo** (Arabic-supporting Google Font). Three weights: Regular 400, SemiBold 600, Bold 700. The same font renders both Latin and Arabic text throughout the app.

---

## Environment Variables

Stored in `.env` at the project root (never committed to git):

| Variable | Where it's used | What it is |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | App (phone) | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | App (phone) | Supabase public key |
| `GROQ_API_KEY` | Edge Functions only | Groq AI key — set in Supabase dashboard Secrets |
| `ANTHROPIC_API_KEY` | Edge Functions only | Claude fallback key — same place |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions only | Bypasses RLS — never expose to the client |

`EXPO_PUBLIC_*` variables get bundled into the JavaScript that runs on the phone. Everything else stays server-side.

---

## Running the App

```bash
npm install          # install dependencies
npx expo start       # start dev server

# From the terminal:
# w → open in browser (fastest for UI testing on PC)
# i → iOS simulator (Mac + Xcode required)
# a → Android emulator (Android Studio required)
# Scan QR with Expo Go on iPhone/Android
```

**First-time setup checklist:**
1. Create a project at supabase.com
2. Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor
3. Copy your project URL and anon key into `.env`
4. Add `GROQ_API_KEY`, `ANTHROPIC_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` in Supabase dashboard → Project Settings → Edge Functions → Secrets
5. Deploy edge functions: `supabase functions deploy` (requires Supabase CLI)

---

## Common Questions

**The app redirects me to login immediately.**
Your Supabase project is probably paused (free tier pauses after ~1 week of inactivity). Go to supabase.com/dashboard and click Resume on your project.

**The "Create account" button isn't visible.**
Scroll down — the keyboard pushes the screen up and the button is below the fold.

**How do I change my calorie target?**
It recalculates automatically when you submit a weekly check-in with new measurements. There's no manual override yet.

**The AI doesn't remember what I told it.**
The AI loads your last 50 chat messages on every call. Long-term preferences (favourite foods, things to avoid) are extracted automatically and stored in the Me tab → Foods I love / Foods I avoid. You can also add them manually there.

**What happens if Groq is down?**
All AI calls automatically fall back to Claude (Anthropic). You won't notice — it may be slightly slower.
