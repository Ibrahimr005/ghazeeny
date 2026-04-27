-- Ghazeeny initial schema
-- Run in Supabase SQL editor or via `supabase db push`.

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade unique not null,
  name text not null,
  age int,
  gender text check (gender in ('male','female')),
  height_cm float,
  weight_kg float,
  target_weight_kg float,
  goal text check (goal in ('lose','gain','maintain')),
  activity_level text check (activity_level in ('sedentary','light','moderate','active')),
  health_conditions text[] default '{}',
  daily_calorie_target int,
  created_at timestamptz default now()
);

create table if not exists public.weekly_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  week_number int,
  weight_kg float not null,
  waist_cm float,
  hips_cm float,
  arms_cm float,
  notes text,
  ai_reaction text,
  checkin_date timestamptz default now()
);

create index if not exists idx_checkins_user_date
  on public.weekly_checkins(user_id, checkin_date desc);

create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  checkin_id uuid references public.weekly_checkins(id) on delete set null,
  week_start_date date,
  plan_json jsonb not null,
  is_current boolean default true,
  created_at timestamptz default now()
);

create index if not exists idx_meal_plans_user_current
  on public.meal_plans(user_id, is_current);

create table if not exists public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  meal_description text,
  meal_name text,
  calories int,
  protein float,
  carbs float,
  fat float,
  meal_time text check (meal_time in ('breakfast','lunch','dinner','snack')),
  logged_at timestamptz default now()
);

create index if not exists idx_food_logs_user_date
  on public.food_logs(user_id, logged_at desc);

create table if not exists public.chat_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role text check (role in ('user','assistant')) not null,
  content text not null,
  created_at timestamptz default now()
);

create index if not exists idx_chat_user_date
  on public.chat_history(user_id, created_at);

create table if not exists public.user_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade unique not null,
  loved_foods text[] default '{}',
  hated_foods text[] default '{}',
  health_conditions text[] default '{}',
  lifestyle_notes text,
  important_mentions text[] default '{}',
  last_updated timestamptz default now()
);

alter table public.profiles         enable row level security;
alter table public.weekly_checkins  enable row level security;
alter table public.meal_plans       enable row level security;
alter table public.food_logs        enable row level security;
alter table public.chat_history     enable row level security;
alter table public.user_memory      enable row level security;

drop policy if exists "Users see own profile" on public.profiles;
create policy "Users see own profile" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users see own checkins" on public.weekly_checkins;
create policy "Users see own checkins" on public.weekly_checkins
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users see own plans" on public.meal_plans;
create policy "Users see own plans" on public.meal_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users see own logs" on public.food_logs;
create policy "Users see own logs" on public.food_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users see own chat" on public.chat_history;
create policy "Users see own chat" on public.chat_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users see own memory" on public.user_memory;
create policy "Users see own memory" on public.user_memory
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
