-- Ghazeeny — foods catalog + workout engine schema
-- Additive migration. Run in Supabase SQL editor or via `supabase db push`.
-- Catalog tables (foods, exercises, splits, days) are globally readable by any
-- authenticated user and writable only by the service role (RLS: select-only).
-- Session/PR tables are user-scoped (RLS: auth.uid() = user_id).

-- ── FOODS CATALOG ───────────────────────────────────────────────────────────
create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_ar text,
  brand text,
  category text,
  calories_per_100g float,
  protein_per_100g float,
  carbs_per_100g float,
  fat_per_100g float,
  fiber_per_100g float,
  sugar_per_100g float,
  serving_size_g float,
  serving_size_label text,
  barcode text,
  image_url text,
  source_url text,
  source_store text,
  incomplete boolean default false,
  verified boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Language-agnostic full-text search over English + Arabic names + brand.
-- 'simple' config lowercases and tokenizes on whitespace/punctuation only,
-- so it indexes Arabic tokens (زبادي) and English tokens (yogurt) alike.
alter table public.foods
  add column if not exists search_tsv tsvector
  generated always as (
    to_tsvector('simple',
      coalesce(name_en, '') || ' ' || coalesce(name_ar, '') || ' ' || coalesce(brand, ''))
  ) stored;

create index if not exists idx_foods_search on public.foods using gin (search_tsv);
create unique index if not exists idx_foods_barcode on public.foods (barcode) where barcode is not null;
create index if not exists idx_foods_brand on public.foods (lower(brand));

create table if not exists public.food_aliases (
  id uuid primary key default gen_random_uuid(),
  food_id uuid references public.foods(id) on delete cascade not null,
  alias text not null
);
create index if not exists idx_food_aliases_food on public.food_aliases(food_id);

-- ── WORKOUT CATALOG ─────────────────────────────────────────────────────────
create table if not exists public.workout_splits (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  days_per_week int not null check (days_per_week between 2 and 7),
  goal text check (goal in ('hypertrophy','strength','endurance','general','fat_loss')),
  level text check (level in ('beginner','intermediate','advanced')),
  description text
);

create table if not exists public.workout_days (
  id uuid primary key default gen_random_uuid(),
  split_id uuid references public.workout_splits(id) on delete cascade not null,
  day_number int not null,
  label text not null,
  muscle_groups text[] default '{}'
);
create index if not exists idx_workout_days_split on public.workout_days(split_id, day_number);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  muscle_group text,
  equipment text,
  video_url text,
  instructions text
);
create index if not exists idx_exercises_muscle on public.exercises(muscle_group);

create table if not exists public.workout_day_exercises (
  id uuid primary key default gen_random_uuid(),
  day_id uuid references public.workout_days(id) on delete cascade not null,
  exercise_id uuid references public.exercises(id) on delete cascade not null,
  sets int not null,
  reps_min int,
  reps_max int,
  rest_seconds int,
  "order" int not null default 0
);
create index if not exists idx_wde_day on public.workout_day_exercises(day_id, "order");

-- ── USER WORKOUT DATA (RLS user-scoped) ─────────────────────────────────────
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  split_day_id uuid references public.workout_days(id) on delete set null,
  started_at timestamptz default now(),
  ended_at timestamptz,
  notes text
);
create index if not exists idx_sessions_user on public.workout_sessions(user_id, started_at desc);

create table if not exists public.session_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.workout_sessions(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  exercise_id uuid references public.exercises(id) on delete set null,
  set_number int not null,
  weight_kg float,
  reps int,
  rpe float,
  completed_at timestamptz default now()
);
create index if not exists idx_session_sets_session on public.session_sets(session_id, set_number);
create index if not exists idx_session_sets_user_ex on public.session_sets(user_id, exercise_id, completed_at desc);

create table if not exists public.personal_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  exercise_id uuid references public.exercises(id) on delete cascade not null,
  weight_kg float not null,
  reps int not null,
  achieved_at timestamptz default now(),
  unique (user_id, exercise_id)
);

-- ── PR AUTO-DETECTION ───────────────────────────────────────────────────────
-- On each set insert, upsert a personal record when weight_kg * reps beats the
-- prior best (estimated-1RM proxy: weight * reps) for that user + exercise.
create or replace function public.detect_personal_record()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  prior_best float;
begin
  if new.weight_kg is null or new.reps is null or new.exercise_id is null then
    return new;
  end if;

  select weight_kg * reps into prior_best
  from public.personal_records
  where user_id = new.user_id and exercise_id = new.exercise_id;

  if prior_best is null or (new.weight_kg * new.reps) > prior_best then
    insert into public.personal_records (user_id, exercise_id, weight_kg, reps, achieved_at)
    values (new.user_id, new.exercise_id, new.weight_kg, new.reps, coalesce(new.completed_at, now()))
    on conflict (user_id, exercise_id)
    do update set weight_kg = excluded.weight_kg,
                  reps = excluded.reps,
                  achieved_at = excluded.achieved_at;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_detect_pr on public.session_sets;
create trigger trg_detect_pr
  after insert on public.session_sets
  for each row execute function public.detect_personal_record();

-- ── RLS ─────────────────────────────────────────────────────────────────────
alter table public.foods                enable row level security;
alter table public.food_aliases         enable row level security;
alter table public.workout_splits       enable row level security;
alter table public.workout_days         enable row level security;
alter table public.exercises            enable row level security;
alter table public.workout_day_exercises enable row level security;
alter table public.workout_sessions     enable row level security;
alter table public.session_sets         enable row level security;
alter table public.personal_records     enable row level security;

-- Catalog: any authenticated user may read; writes only via service role (bypasses RLS).
drop policy if exists "Anyone reads foods" on public.foods;
create policy "Anyone reads foods" on public.foods for select using (auth.role() = 'authenticated');

drop policy if exists "Anyone reads food_aliases" on public.food_aliases;
create policy "Anyone reads food_aliases" on public.food_aliases for select using (auth.role() = 'authenticated');

drop policy if exists "Anyone reads splits" on public.workout_splits;
create policy "Anyone reads splits" on public.workout_splits for select using (auth.role() = 'authenticated');

drop policy if exists "Anyone reads days" on public.workout_days;
create policy "Anyone reads days" on public.workout_days for select using (auth.role() = 'authenticated');

drop policy if exists "Anyone reads exercises" on public.exercises;
create policy "Anyone reads exercises" on public.exercises for select using (auth.role() = 'authenticated');

drop policy if exists "Anyone reads day_exercises" on public.workout_day_exercises;
create policy "Anyone reads day_exercises" on public.workout_day_exercises for select using (auth.role() = 'authenticated');

-- User-scoped tables.
drop policy if exists "Users see own sessions" on public.workout_sessions;
create policy "Users see own sessions" on public.workout_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users see own sets" on public.session_sets;
create policy "Users see own sets" on public.session_sets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users see own PRs" on public.personal_records;
create policy "Users see own PRs" on public.personal_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
