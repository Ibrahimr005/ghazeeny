-- Ghazeeny — chat sessions ("visits")
-- Each weekly check-in is a "visit" with the nutritionist. A session groups the
-- messages of one visit. Long-term memory (profiles, user_memory, prior visit
-- summaries) is fed across visits so Ghazeeny never re-introduces itself.
-- Run in Supabase SQL editor or via `supabase db push`.

create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  checkin_id uuid references public.weekly_checkins(id) on delete set null,
  title text,
  summary text,
  is_current boolean not null default true,
  started_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create index if not exists idx_chat_sessions_user_current
  on public.chat_sessions(user_id, is_current, last_message_at desc);

-- At most one current ("open") visit per user.
create unique index if not exists uniq_chat_sessions_one_current
  on public.chat_sessions(user_id) where is_current;

alter table public.chat_history
  add column if not exists session_id uuid references public.chat_sessions(id) on delete cascade;

create index if not exists idx_chat_history_session
  on public.chat_history(session_id, created_at);

alter table public.chat_sessions enable row level security;

drop policy if exists "Users see own sessions" on public.chat_sessions;
create policy "Users see own sessions" on public.chat_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Backfill: attach any pre-existing chat history to a single current visit per user.
do $$
declare
  r record;
  sid uuid;
begin
  for r in
    select distinct user_id from public.chat_history where session_id is null
  loop
    insert into public.chat_sessions (user_id, title, is_current)
    values (r.user_id, 'First visit', true)
    returning id into sid;

    update public.chat_history
      set session_id = sid
      where user_id = r.user_id and session_id is null;
  end loop;
end $$;
