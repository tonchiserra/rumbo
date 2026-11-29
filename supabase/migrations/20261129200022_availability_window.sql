-- =====================================================================
-- Rumbo · Availability window
-- Spec 8.2: a driver is available for 12 hours at most. The Server Action
-- computes it (computeAvailableUntil); this trigger enforces it for any
-- write, because a signed-in driver can also call the Data API directly.
-- One minute of margin covers the clock difference between the app server
-- and the database. It applies to everyone (admin, seed and scripts too).
-- =====================================================================

create function private.limit_availability_window()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.available_until > now() + interval '12 hours 1 minute' then
    raise exception 'Availability cannot last more than 12 hours' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger availabilities_limit_window
  before insert or update on public.availabilities
  for each row execute function private.limit_availability_window();
