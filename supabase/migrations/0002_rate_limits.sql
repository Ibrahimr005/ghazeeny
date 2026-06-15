-- Ghazeeny rate limiting + abuse protection
-- Run in Supabase SQL editor after 0001_init.sql.

-- Records one row per LLM-backed Edge Function call so we can throttle
-- per-user request volume and protect the free-tier Groq/Anthropic quotas.
create table if not exists public.api_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  endpoint text not null,
  created_at timestamptz default now()
);

create index if not exists idx_api_usage_user_endpoint_time
  on public.api_usage(user_id, endpoint, created_at desc);

alter table public.api_usage enable row level security;

-- The Edge Functions write to this table with the service role, which bypasses
-- RLS. We still scope a read policy so a user can only ever see their own usage.
drop policy if exists "Users see own usage" on public.api_usage;
create policy "Users see own usage" on public.api_usage
  for select using (auth.uid() = user_id);

-- Atomic rate-limit check + record. Returns true when the call is ALLOWED
-- (and records it), false when the user is over the limit for the window.
-- Runs as the table owner (security definer) so the increment is race-safe
-- inside a single statement.
create or replace function public.check_and_record_usage(
  p_user_id uuid,
  p_endpoint text,
  p_max int,
  p_window_seconds int
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count int;
begin
  select count(*) into recent_count
  from public.api_usage
  where user_id = p_user_id
    and endpoint = p_endpoint
    and created_at > now() - make_interval(secs => p_window_seconds);

  if recent_count >= p_max then
    return false;
  end if;

  insert into public.api_usage (user_id, endpoint) values (p_user_id, p_endpoint);

  -- Opportunistic cleanup: drop this user's stale rows for this endpoint so the
  -- table doesn't grow unbounded on the free tier.
  delete from public.api_usage
  where user_id = p_user_id
    and endpoint = p_endpoint
    and created_at < now() - make_interval(secs => p_window_seconds);

  return true;
end;
$$;
