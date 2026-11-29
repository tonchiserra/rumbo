-- =====================================================================
-- Rumbo · Base schema
-- Tables, types, constraints and indexes. Every table is created with
-- RLS enabled and NO policies (closed). Policies and GRANTs live in the
-- "security" migration.
-- =====================================================================

-- No function created from here on is executable by PUBLIC.
-- Every function that must be callable declares its own explicit GRANTs.
alter default privileges revoke execute on functions from public;

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.user_role as enum ('driver', 'admin');
create type public.driver_status as enum ('pending', 'active', 'suspended');
create type public.driver_source as enum ('admin', 'signup');
create type public.shift_period as enum ('day', 'night');
create type public.ride_status as enum ('published', 'cancelled');

-- ---------------------------------------------------------------------
-- Utilities
-- ---------------------------------------------------------------------
create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- towns
-- ---------------------------------------------------------------------
create table public.towns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint towns_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null
    constraint towns_name_length check (char_length(name) between 2 and 80),
  province text not null
    constraint towns_province_length check (char_length(province) between 2 and 80),
  time_zone text not null default 'America/Argentina/Buenos_Aires',
  day_shift_start time not null default '06:00',
  night_shift_start time not null default '22:00',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint towns_shift_order check (day_shift_start < night_shift_start)
);

create trigger towns_updated_at
  before update on public.towns
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- profiles (1 to 1 with auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'driver',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

create function private.create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.create_profile();

-- ---------------------------------------------------------------------
-- drivers
-- ---------------------------------------------------------------------
create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  town_id uuid not null references public.towns (id),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null
    constraint drivers_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  name text not null
    constraint drivers_name_length check (char_length(name) between 2 and 80),
  photo_path text
    constraint drivers_photo_path_length check (char_length(photo_path) <= 200),
  phone text not null
    constraint drivers_phone_e164 check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  whatsapp text
    constraint drivers_whatsapp_e164 check (whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  bio text
    constraint drivers_bio_length check (char_length(bio) <= 500),
  vehicle_make text
    constraint drivers_vehicle_make_length check (char_length(vehicle_make) <= 40),
  vehicle_model text
    constraint drivers_vehicle_model_length check (char_length(vehicle_model) <= 40),
  vehicle_color text
    constraint drivers_vehicle_color_length check (char_length(vehicle_color) <= 30),
  vehicle_seats smallint
    constraint drivers_vehicle_seats_range check (vehicle_seats between 1 and 20),
  status public.driver_status not null default 'pending',
  visible boolean not null default false,
  source public.driver_source not null default 'signup',
  consented_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint drivers_slug_unique unique (town_id, slug),
  -- Allows composite foreign keys that guarantee the same town.
  constraint drivers_id_town unique (id, town_id),
  constraint drivers_visible_requires_consent check (not visible or consented_at is not null)
);

create trigger drivers_updated_at
  before update on public.drivers
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- services and driver_services
-- ---------------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint services_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null
    constraint services_name_length check (char_length(name) between 2 and 60),
  icon text
    constraint services_icon_length check (char_length(icon) <= 40),
  created_at timestamptz not null default now()
);

create table public.driver_services (
  driver_id uuid not null references public.drivers (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (driver_id, service_id)
);

create index driver_services_service_idx on public.driver_services (service_id);

-- ---------------------------------------------------------------------
-- duty_shifts
-- ---------------------------------------------------------------------
create table public.duty_shifts (
  id uuid primary key default gen_random_uuid(),
  town_id uuid not null references public.towns (id),
  date date not null,
  period public.shift_period not null,
  driver_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint duty_shifts_unique unique (town_id, date, period),
  constraint duty_shifts_driver_fk foreign key (driver_id, town_id)
    references public.drivers (id, town_id)
);

create index duty_shifts_driver_idx on public.duty_shifts (driver_id, date);

create trigger duty_shifts_updated_at
  before update on public.duty_shifts
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- destinations
-- ---------------------------------------------------------------------
create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  town_id uuid not null references public.towns (id),
  name text not null
    constraint destinations_name_length check (char_length(name) between 2 and 60),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint destinations_name_unique unique (town_id, name),
  constraint destinations_id_town unique (id, town_id)
);

create trigger destinations_updated_at
  before update on public.destinations
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- fares (driver_id null = the town's base fare)
-- ---------------------------------------------------------------------
create table public.fares (
  id uuid primary key default gen_random_uuid(),
  town_id uuid not null references public.towns (id),
  destination_id uuid not null,
  driver_id uuid,
  price integer not null
    constraint fares_price_range check (price between 0 and 100000000),
  note text
    constraint fares_note_length check (char_length(note) <= 140),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fares_unique unique nulls not distinct (destination_id, driver_id),
  constraint fares_destination_fk foreign key (destination_id, town_id)
    references public.destinations (id, town_id) on delete cascade,
  constraint fares_driver_fk foreign key (driver_id, town_id)
    references public.drivers (id, town_id) on delete cascade
);

create index fares_driver_idx on public.fares (driver_id);
create index fares_town_idx on public.fares (town_id);

create trigger fares_updated_at
  before update on public.fares
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- shared_rides
-- ---------------------------------------------------------------------
create table public.shared_rides (
  id uuid primary key default gen_random_uuid(),
  town_id uuid not null references public.towns (id),
  driver_id uuid not null,
  origin text not null
    constraint shared_rides_origin_length check (char_length(origin) between 2 and 80),
  destination text not null
    constraint shared_rides_destination_length check (char_length(destination) between 2 and 80),
  departs_at timestamptz not null,
  total_seats smallint not null
    constraint shared_rides_total_seats_range check (total_seats between 1 and 20),
  available_seats smallint not null,
  price_per_person integer not null
    constraint shared_rides_price_per_person_range check (price_per_person between 0 and 100000000),
  meeting_point text
    constraint shared_rides_meeting_point_length check (char_length(meeting_point) <= 120),
  notes text
    constraint shared_rides_notes_length check (char_length(notes) <= 300),
  status public.ride_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shared_rides_available_seats_range check (available_seats between 0 and total_seats),
  constraint shared_rides_driver_fk foreign key (driver_id, town_id)
    references public.drivers (id, town_id) on delete cascade
);

create index shared_rides_town_departs_idx on public.shared_rides (town_id, departs_at);
create index shared_rides_driver_idx on public.shared_rides (driver_id);

create trigger shared_rides_updated_at
  before update on public.shared_rides
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- availabilities (published to Realtime; public data only)
-- ---------------------------------------------------------------------
create table public.availabilities (
  driver_id uuid primary key,
  town_id uuid not null,
  available_until timestamptz not null,
  updated_at timestamptz not null default now(),
  constraint availabilities_driver_fk foreign key (driver_id, town_id)
    references public.drivers (id, town_id) on delete cascade
);

create index availabilities_town_idx on public.availabilities (town_id, available_until);

create trigger availabilities_updated_at
  before update on public.availabilities
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- invitations (only the token hash is stored)
-- ---------------------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index invitations_driver_idx on public.invitations (driver_id);
create index invitations_created_by_idx on public.invitations (created_by);

-- ---------------------------------------------------------------------
-- claim_attempts (rate limit for invitation claims)
-- ---------------------------------------------------------------------
create table public.claim_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  succeeded boolean not null,
  created_at timestamptz not null default now()
);

create index claim_attempts_user_idx on public.claim_attempts (user_id, created_at);

-- ---------------------------------------------------------------------
-- RLS enabled on every table (closed until policies are defined)
-- ---------------------------------------------------------------------
alter table public.towns enable row level security;
alter table public.profiles enable row level security;
alter table public.drivers enable row level security;
alter table public.services enable row level security;
alter table public.driver_services enable row level security;
alter table public.duty_shifts enable row level security;
alter table public.destinations enable row level security;
alter table public.fares enable row level security;
alter table public.shared_rides enable row level security;
alter table public.availabilities enable row level security;
alter table public.invitations enable row level security;
alter table public.claim_attempts enable row level security;
