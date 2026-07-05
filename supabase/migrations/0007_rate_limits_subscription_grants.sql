-- Ghazeeny — sync rate-limit + subscription schema and lock down functions.
-- These mirror 0002/0003/0004 (which had never been applied to the live DB)
-- plus EXECUTE-grant hardening on the security-definer functions.

create table if not exists public.api_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  endpoint text not null,
  created_at timestamptz default now()
);

create index if not exists idx_api_usage_user_endpoint_time
  on public.api_usage(user_id, endpoint, created_at desc);

alter table public.api_usage enable row level security;

drop policy if exists "Users see own usage" on public.api_usage;
create policy "Users see own usage" on public.api_usage
  for select using (auth.uid() = user_id);

create or replace function public.check_and_record_usage(
  p_user_id        uuid,
  p_endpoint       text,
  p_max            int,
  p_window_seconds int
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count int;
begin
  perform pg_advisory_xact_lock(
    ('x' || substr(md5(p_user_id::text || '|' || p_endpoint), 1, 16))::bit(64)::bigint
  );

  select count(*) into recent_count
  from public.api_usage
  where user_id = p_user_id
    and endpoint = p_endpoint
    and created_at > now() - make_interval(secs => p_window_seconds);

  if recent_count >= p_max then
    return false;
  end if;

  insert into public.api_usage (user_id, endpoint)
  values (p_user_id, p_endpoint);

  delete from public.api_usage
  where id in (
    select id from public.api_usage
    where user_id = p_user_id and endpoint = p_endpoint
    order by created_at desc
    offset 1000
  );

  return true;
end;
$$;

alter table public.profiles
  add column if not exists subscription_tier text not null default 'free'
  check (subscription_tier in ('free', 'pro'));

revoke execute on function public.check_and_record_usage(uuid, text, int, int) from public, anon, authenticated;
grant execute on function public.check_and_record_usage(uuid, text, int, int) to service_role;

revoke execute on function public.start_new_visit(uuid, uuid) from public, anon, authenticated;
grant execute on function public.start_new_visit(uuid, uuid) to service_role;