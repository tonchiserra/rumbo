-- =====================================================================
-- Rumbo · Bus schedules (colectivos)
--
-- A simplified GTFS: companies, stops, and trips as an ordered list of stops
-- with their times. One trip ("Totoras 05:30 → Cañada de Gómez 06:05 →
-- Rosario 07:20") answers both "to Cañada" and "to Rosario"; the way back is
-- another trip. A stop belongs to a locality ("Rosario") and, when that
-- locality is a Rumbo town, to the town: Rosario can be a destination before
-- it joins Rumbo, and adding a town needs no schema change.
--
-- Trips run on day types (weekday, saturday, sunday); a holiday runs the
-- sunday schedule. Holidays are national (town_id null) or local.
--
-- Everything is public to read. Nobody writes through the API yet: the admin
-- loads the data with SQL (spec "Bus schedules"). Editors with their own
-- permission come later.
-- =====================================================================

create type public.bus_service_day as enum ('weekday', 'saturday', 'sunday');

create table public.bus_companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  website text,
  created_at timestamptz not null default now(),
  constraint bus_companies_name_unique unique (name),
  constraint bus_companies_name_length check (char_length(name) between 2 and 80)
);

comment on table public.bus_companies is 'Bus companies (empresas de colectivos). Loaded by the admin with SQL.';

create table public.bus_stops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  locality text not null,
  town_id uuid references public.towns (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint bus_stops_unique unique (locality, name),
  constraint bus_stops_name_length check (char_length(name) between 2 and 80),
  constraint bus_stops_locality_length check (char_length(locality) between 2 and 80)
);

comment on table public.bus_stops is
  'A stop ("Terminal de Rosario") in a locality ("Rosario"). town_id is set when the locality is a Rumbo town.';

create index bus_stops_town_idx on public.bus_stops (town_id);

create table public.bus_trips (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.bus_companies (id) on delete cascade,
  route_name text,
  service_days public.bus_service_day[] not null,
  valid_from date,
  valid_until date,
  notes text,
  created_at timestamptz not null default now(),
  constraint bus_trips_service_days_not_empty check (cardinality(service_days) > 0),
  constraint bus_trips_validity check (valid_from is null or valid_until is null or valid_until >= valid_from)
);

comment on table public.bus_trips is
  'One departure of a company, on some day types (a holiday runs the sunday schedule), optionally for a season.';

create index bus_trips_company_idx on public.bus_trips (company_id);

create table public.bus_trip_stops (
  trip_id uuid not null references public.bus_trips (id) on delete cascade,
  stop_sequence smallint not null,
  stop_id uuid not null references public.bus_stops (id) on delete restrict,
  departs_at time not null,
  day_offset smallint not null default 0,
  primary key (trip_id, stop_sequence),
  constraint bus_trip_stops_sequence_positive check (stop_sequence > 0),
  constraint bus_trip_stops_day_offset_range check (day_offset between 0 and 1)
);

comment on table public.bus_trip_stops is
  'The stops of a trip in order, with the local time it passes (the arrival, at the last one). day_offset = 1 after midnight.';

create index bus_trip_stops_stop_idx on public.bus_trip_stops (stop_id);

create table public.holidays (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  name text not null,
  town_id uuid references public.towns (id) on delete cascade,
  constraint holidays_unique unique nulls not distinct (date, town_id),
  constraint holidays_name_length check (char_length(name) between 2 and 120)
);

comment on table public.holidays is 'Holidays: national (town_id null) or local. Buses run their sunday schedule on them.';

create index holidays_town_idx on public.holidays (town_id, date);

-- ---------------------------------------------------------------------
-- RLS: public read; no write policies (the admin loads with SQL).
-- ---------------------------------------------------------------------
alter table public.bus_companies enable row level security;
alter table public.bus_stops enable row level security;
alter table public.bus_trips enable row level security;
alter table public.bus_trip_stops enable row level security;
alter table public.holidays enable row level security;

create policy "bus_companies: public read" on public.bus_companies
  for select to anon, authenticated using (true);
create policy "bus_stops: public read" on public.bus_stops
  for select to anon, authenticated using (true);
create policy "bus_trips: public read" on public.bus_trips
  for select to anon, authenticated using (true);
create policy "bus_trip_stops: public read" on public.bus_trip_stops
  for select to anon, authenticated using (true);
create policy "holidays: public read" on public.holidays
  for select to anon, authenticated using (true);

grant select on
  public.bus_companies,
  public.bus_stops,
  public.bus_trips,
  public.bus_trip_stops,
  public.holidays
to anon, authenticated;
