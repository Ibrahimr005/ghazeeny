-- Ghazeeny — atomic "start a new visit"
-- Closes the current visit and opens a new one in a single serialised write so
-- the one-current-visit-per-user invariant (uniq_chat_sessions_one_current)
-- can never be violated by concurrent calls. Called from the start-session
-- edge function via svc.rpc('start_new_visit', ...).

create or replace function public.start_new_visit(
  p_user_id uuid,
  p_checkin_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  update public.chat_sessions
    set is_current = false
    where user_id = p_user_id and is_current = true;

  insert into public.chat_sessions (user_id, is_current, checkin_id)
    values (p_user_id, true, p_checkin_id)
    returning id into new_id;

  return new_id;
end;
$$;