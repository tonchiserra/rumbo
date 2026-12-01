-- =====================================================================
-- Rumbo · Ride requests (pedidos de viaje)
--
-- A signed-in passenger asks for a taxi from the app: the address to be
-- picked up at and where they go. The active, visible drivers of the town
-- see the open requests and one of them accepts it; the passenger is told
-- at once and they get in touch over WhatsApp or a call (spec
-- "2026-11-30-ride-requests-design.md"). An open request waits 20 minutes.
--
-- Privacy:
--   - The passenger's contact (name and WhatsApp) lives in
--     ride_request_contacts: only the passenger and the driver who accepted
--     read it.
--   - Drivers never read other people's rows of ride_requests: the open
--     requests of their town come from open_ride_requests(), which leaves
--     out the account (user_id).
--   - Writes go through create_ride_request() and accept_ride_request(),
--     which enforce one open request per account, a rate limit and an
--     atomic acceptance. The passenger cancels with a plain UPDATE (RLS).
--
-- Realtime: the session cookies are httpOnly, so the browser has no session
-- for Postgres Changes with RLS. A trigger broadcasts on public topics only
-- that a request changed (its id and status, never addresses or contacts),
-- and the page then reads again through the server with the session:
--   ride-requests:<town_id>  drivers of the town (new, taken, cancelled)
--   ride-request:<id>        the passenger waiting for that request
-- =====================================================================

create type public.ride_request_status as enum ('open', 'accepted', 'cancelled');

create table public.ride_requests (
  id uuid primary key default gen_random_uuid(),
  town_id uuid not null references public.towns (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  origin text not null
    constraint ride_requests_origin_length check (char_length(origin) between 3 and 120),
  destination text not null
    constraint ride_requests_destination_length check (char_length(destination) between 3 and 120),
  passengers smallint not null default 1
    constraint ride_requests_passengers_range check (passengers between 1 and 6),
  notes text
    constraint ride_requests_notes_length check (char_length(notes) <= 200),
  status public.ride_request_status not null default 'open',
  -- "Expired" is not a status: an open request whose expires_at passed.
  expires_at timestamptz not null,
  driver_id uuid,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ride_requests_expiry_after_creation check (expires_at > created_at),
  -- The driver who accepts belongs to the town of the request. If that driver is deleted the
  -- request keeps its history without them (only driver_id becomes null).
  constraint ride_requests_driver_fk foreign key (driver_id, town_id)
    references public.drivers (id, town_id) on delete set null (driver_id),
  -- An accepted request has its acceptance time; an open one has no driver. A cancelled one may
  -- have been accepted before.
  constraint ride_requests_acceptance check (
    (status <> 'accepted' or accepted_at is not null)
    and (status <> 'open' or (accepted_at is null and driver_id is null))
    and (driver_id is null or accepted_at is not null)
  )
);

comment on table public.ride_requests is
  'A passenger asks for a taxi now: origin and destination addresses. Drivers read the open ones through open_ride_requests().';

create index ride_requests_town_idx on public.ride_requests (town_id, created_at);
create index ride_requests_user_idx on public.ride_requests (user_id, created_at);
create index ride_requests_driver_idx on public.ride_requests (driver_id, town_id);

create trigger ride_requests_updated_at
  before update on public.ride_requests
  for each row execute function private.touch_updated_at();

create table public.ride_request_contacts (
  request_id uuid primary key references public.ride_requests (id) on delete cascade,
  name text not null
    constraint ride_request_contacts_name_length check (char_length(name) between 2 and 80),
  -- An Argentine mobile in E.164: the driver writes over WhatsApp or calls.
  phone text not null
    constraint ride_request_contacts_phone_format check (phone ~ '^\+549[0-9]{10}$'),
  created_at timestamptz not null default now()
);

comment on table public.ride_request_contacts is
  'The passenger''s contact for a ride request. Only the passenger and the driver who accepted read it.';

-- ---------------------------------------------------------------------
-- RLS. One policy per command (no overlapping permissive policies).
-- ---------------------------------------------------------------------
alter table public.ride_requests enable row level security;
alter table public.ride_request_contacts enable row level security;

create policy "ride_requests: passenger, accepting driver and admin read" on public.ride_requests
  for select to authenticated using (
    user_id = (select auth.uid())
    or driver_id = (select private.my_driver_id())
    or (select private.is_admin())
  );
-- The passenger only cancels (the column grant allows nothing but status); the admin moderates.
create policy "ride_requests: passenger cancels, admin moderates" on public.ride_requests
  for update to authenticated
  using ((user_id = (select auth.uid()) and status <> 'cancelled') or (select private.is_admin()))
  with check ((user_id = (select auth.uid()) and status = 'cancelled') or (select private.is_admin()));
create policy "ride_requests: admin deletes" on public.ride_requests
  for delete to authenticated using ((select private.is_admin()));

create policy "ride_request_contacts: passenger, accepting driver and admin read" on public.ride_request_contacts
  for select to authenticated using (
    (select private.is_admin())
    or exists (
      select 1 from public.ride_requests r
       where r.id = request_id
         and (r.user_id = (select auth.uid()) or r.driver_id = (select private.my_driver_id()))
    )
  );

-- anon gets nothing. Inserts only through create_ride_request().
grant select on public.ride_requests to authenticated;
grant update (status) on public.ride_requests to authenticated;
grant delete on public.ride_requests to authenticated;
grant select on public.ride_request_contacts to authenticated;

-- ---------------------------------------------------------------------
-- create_ride_request: one open request per account, at most 6 an hour.
-- ---------------------------------------------------------------------
create function public.create_ride_request(
  p_town_id uuid,
  p_origin text,
  p_destination text,
  p_passengers integer,
  p_notes text,
  p_contact_name text,
  p_contact_phone text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Sign in to request a ride' using errcode = '42501';
  end if;

  if not exists (select 1 from public.towns t where t.id = p_town_id and t.active) then
    raise exception 'Unknown town' using errcode = '22023';
  end if;

  -- Serializes two submissions of the same account, so the checks below hold.
  perform 1 from public.profiles p where p.id = v_user for update;

  if exists (
    select 1 from public.ride_requests r
     where r.user_id = v_user and r.status = 'open' and r.expires_at > now()
  ) then
    raise exception 'There is already an open ride request' using errcode = '23505';
  end if;

  if (
    select count(*) from public.ride_requests r
     where r.user_id = v_user and r.created_at > now() - interval '1 hour'
  ) >= 6 then
    raise exception 'Too many ride requests' using errcode = '54000';
  end if;

  insert into public.ride_requests (town_id, user_id, origin, destination, passengers, notes, expires_at)
  values (p_town_id, v_user, p_origin, p_destination, p_passengers, nullif(p_notes, ''), now() + interval '20 minutes')
  returning id into v_id;

  insert into public.ride_request_contacts (request_id, name, phone)
  values (v_id, p_contact_name, p_contact_phone);

  return v_id;
end;
$$;

comment on function public.create_ride_request(uuid, text, text, integer, text, text, text) is
  'Creates an open ride request (20 minutes) with its contact for the signed-in account. 23505: one already open; 54000: more than 6 in an hour.';

-- ---------------------------------------------------------------------
-- open_ride_requests: what a driver sees before accepting (no account,
-- no contact). Empty unless the caller is an active, visible driver.
-- ---------------------------------------------------------------------
create function public.open_ride_requests()
returns table (
  id uuid,
  origin text,
  destination text,
  passengers smallint,
  notes text,
  created_at timestamptz,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.origin, r.destination, r.passengers, r.notes, r.created_at, r.expires_at
    from public.ride_requests r
    join public.drivers d on d.town_id = r.town_id
   where d.user_id = (select auth.uid())
     and d.status = 'active'
     and d.visible
     and r.status = 'open'
     and r.expires_at > now()
     and r.user_id <> (select auth.uid())
   order by r.created_at;
$$;

-- ---------------------------------------------------------------------
-- accept_ride_request: the first driver wins. Returns the outcome:
--   'accepted'   accepted now (or already by this driver)
--   'taken'      another driver accepted it first
--   'cancelled'  the passenger cancelled it
--   'expired'    nobody accepted it in time
--   'not-found'  no such request in the driver's town (or it is their own)
--   'forbidden'  the caller is not an active, visible driver
-- ---------------------------------------------------------------------
create function public.accept_ride_request(p_request_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_driver_id uuid;
  v_town_id uuid;
  v_request public.ride_requests%rowtype;
begin
  select d.id, d.town_id into v_driver_id, v_town_id
    from public.drivers d
   where d.user_id = v_user and d.status = 'active' and d.visible;
  if v_driver_id is null then
    return 'forbidden';
  end if;

  -- A concurrent acceptance waits for the row lock and then finds the request no longer open.
  update public.ride_requests r
     set status = 'accepted', driver_id = v_driver_id, accepted_at = now()
   where r.id = p_request_id
     and r.town_id = v_town_id
     and r.user_id <> v_user
     and r.status = 'open'
     and r.expires_at > now();
  if found then
    return 'accepted';
  end if;

  select * into v_request from public.ride_requests r where r.id = p_request_id;
  if not found or v_request.town_id <> v_town_id or v_request.user_id = v_user then
    return 'not-found';
  end if;
  if v_request.status = 'accepted' then
    return case when v_request.driver_id = v_driver_id then 'accepted' else 'taken' end;
  end if;
  if v_request.status = 'cancelled' then
    return 'cancelled';
  end if;
  return 'expired';
end;
$$;

revoke execute on function public.create_ride_request(uuid, text, text, integer, text, text, text) from public, anon;
revoke execute on function public.open_ride_requests() from public, anon;
revoke execute on function public.accept_ride_request(uuid) from public, anon;
grant execute on function public.create_ride_request(uuid, text, text, integer, text, text, text) to authenticated;
grant execute on function public.open_ride_requests() to authenticated;
grant execute on function public.accept_ride_request(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Broadcast: "something changed", never the data (public topics).
-- realtime.send() catches its own errors, so a broadcast never blocks a
-- request. SECURITY DEFINER because the passenger's cancel runs as
-- authenticated.
-- ---------------------------------------------------------------------
create function private.broadcast_ride_request_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('id', new.id, 'status', new.status),
    'changed',
    'ride-requests:' || new.town_id::text,
    false
  );
  perform realtime.send(
    jsonb_build_object('id', new.id, 'status', new.status),
    'changed',
    'ride-request:' || new.id::text,
    false
  );
  return null;
end;
$$;

create trigger ride_requests_broadcast
  after insert or update of status on public.ride_requests
  for each row execute function private.broadcast_ride_request_change();
