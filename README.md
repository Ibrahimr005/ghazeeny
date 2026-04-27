# Ghazeeny

Personal Egyptian nutritionist mobile app. English UI with bilingual Arabic/English AI chat. Built on Expo, Supabase, and Groq.

## Stack
- React Native + Expo SDK 51 (TypeScript, expo-router file-based nav)
- NativeWind v4 (Tailwind for React Native)
- Supabase (Postgres + Auth + Edge Functions)
- Groq llama-3.3-70b-versatile primary AI, Anthropic Claude fallback
- @expo-google-fonts/cairo for Arabic chat rendering

## Setup

```bash
npm install
cp .env.example .env
npx expo start
```

Open the QR code in Expo Go on iPhone.

## Supabase Setup

1. Create a project at https://supabase.com
2. Run the migration in supabase/migrations/0001_init.sql via the SQL editor
3. Set Edge Function secrets: supabase secrets set GROQ_API_KEY=... ANTHROPIC_API_KEY=...
4. Deploy: supabase functions deploy ai-chat generate-meal-plan swap-meal parse-food-log

## Project Structure
- app/ — expo-router screens (auth, onboarding, tabs)
- components/ — reusable UI
- services/ — Supabase client + Edge Function callers
- hooks/ — domain hooks
- utils/ — nutrition math, Arabic detection, Egyptian food DB
- constants/colors.ts — design tokens
- supabase/functions/ — Deno Edge Functions
- design-system/ — Source-of-truth design specs
