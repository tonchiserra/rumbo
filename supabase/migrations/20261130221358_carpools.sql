-- =====================================================================
-- Rumbo · Carpools (autos particulares)
--
-- Anyone with an account who travels by car publishes the trip so others
-- join and share the costs (fuel, tolls): it is not a transport service and
-- there is no payment in the app. Whoever wants to join writes to the
-- contact over WhatsApp, as with the taxis (spec "Carpools").
--
-- The contact (name and WhatsApp) is stored with each trip, typed in the
-- form, and is public while the trip is published and upcoming: publishing
-- requires accepting that. The account behind it (user_id) is never public.
-- =====================================================================

create table public.carpools (
  id uuid primary key default gen_random_uuid(),
  town_id uuid not null references public.towns (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  origin text not null
    constraint carpools_origin_length check (char_length(origin) between 2 and 80),
  destination text not null
    constraint carpools_destination_length check (char_length(destination) between 2 and 80),
  departs_at timestamptz not null,
  total_seats smallint not null
    constraint carpools_total_seats_range check (total_seats between 1 and 8),
  available_seats smallint not null,
  contribution integer
    constraint carpools_contribution_range check (contribution between 1 and 200000),
  meeting_point text
    constraint carpools_meeting_point_length check (char_length(meeting_point) <= 120),
  notes text
    constraint carpools_notes_length check (char_length(notes) <= 300),
  contact_name text not null
    constraint carpools_contact_name_length check (char_length(contact_name) between 2 and 80),
  contact_phone text not null
    -- An Argentine mobile in E.164: the way to join is WhatsApp.
    constraint carpools_contact_phone_format check (contact_phone ~ '^\+549[0-9]{10}$'),
  status public.ride_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint carpools_available_seats_range check (available_seats between 0 and total_seats)
);

comment on table public.carpools is
  'A private car trip to share costs. contribution is per person, in pesos; null means "a convenir".';

create index carpools_town_idx on public.carpools (town_id, departs_at);
create index carpools_user_idx on public.carpools (user_id);

create trigger carpools_updated_at
  before update on public.carpools
  for each row execute function private.touch_updated_at();

alter table public.carpools enable row level security;

create policy "carpools: public read" on public.carpools
  for select to anon, authenticated using (status = 'published' and departs_at > now());
create policy "carpools: owner reads their own" on public.carpools
  for select to authenticated using (user_id = (select auth.uid()));
create policy "carpools: owner publishes" on public.carpools
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and status = 'published'
    and available_seats = total_seats
    and departs_at > now()
  );
create policy "carpools: owner updates their own" on public.carpools
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "carpools: admin manages" on public.carpools
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- anon reads the trip and its contact, never the account.
grant select (
  id, town_id, origin, destination, departs_at, total_seats, available_seats, contribution,
  meeting_point, notes, contact_name, contact_phone, status
) on public.carpools to anon;
grant select on public.carpools to authenticated;

-- user_id comes from its default (auth.uid()); after publishing only the seats and the status change.
grant insert (
  town_id, origin, destination, departs_at, total_seats, available_seats, contribution,
  meeting_point, notes, contact_name, contact_phone
) on public.carpools to authenticated;
grant update (available_seats, status) on public.carpools to authenticated;
-- The admin removes abusive trips (the policy is admin only).
grant delete on public.carpools to authenticated;
