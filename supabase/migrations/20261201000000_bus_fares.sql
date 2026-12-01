-- =====================================================================
-- Rumbo · Bus fares (precio del boleto)
--
-- The price of a ticket from a Rumbo town to a locality, per company, as
-- published in the company's price list (updated_on is the list's date).
-- A locality can have a price even without loaded schedules (Güemes
-- publishes fares to Rafaela, for example). Like the bus schedules, the
-- admin loads them with SQL as the table owner: public read only, no
-- write grants. Companies that only take cash say so (cash_only).
-- =====================================================================

alter table public.bus_companies
  add column cash_only boolean not null default false;

comment on column public.bus_companies.cash_only is
  'Tickets are paid in cash only ("Boletos solo en efectivo").';

create table public.bus_fares (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.bus_companies (id) on delete cascade,
  -- Where the ticket is bought from: always a Rumbo town (the page of that town lists it).
  town_id uuid not null references public.towns (id) on delete cascade,
  -- Matches bus_stops.locality when the destination has schedules.
  destination_locality text not null
    constraint bus_fares_destination_length check (char_length(destination_locality) between 2 and 80),
  price integer not null
    constraint bus_fares_price_range check (price between 1 and 10000000),
  updated_on date not null,
  created_at timestamptz not null default now(),
  constraint bus_fares_unique unique (company_id, town_id, destination_locality)
);

comment on table public.bus_fares is
  'Ticket price in pesos from a town to a locality, per company. updated_on: date of the published price list.';

create index bus_fares_town_idx on public.bus_fares (town_id, destination_locality);

alter table public.bus_fares enable row level security;

create policy "bus_fares: public read" on public.bus_fares
  for select to anon, authenticated using (true);

grant select on public.bus_fares to anon, authenticated;
