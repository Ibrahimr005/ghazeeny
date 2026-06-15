-- Fix TOCTOU race condition in check_and_record_usage.
-- Uses pg_advisory_xact_lock to serialize concurrent requests per (user, endpoint),
-- preventing two simultaneous requests from both reading count < max before either inserts.

create or replace function public.check_and_record_usage(
  p_user_id       uuid,
  p_endpoint      text,
  p_max           int,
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
  -- Serialize per (user, endpoint): hash both into a single bigint lock key.
  -- xact lock is automatically released at transaction end.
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

  -- Keep only the last 1000 rows per user per endpoint to prevent unbounded growth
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
