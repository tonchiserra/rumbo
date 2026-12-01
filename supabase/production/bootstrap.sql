-- =====================================================================
-- Rumbo · Reference data for the PRODUCTION project
-- The first town and the services catalog: real, public data, no people.
-- Drivers, destinations, fares and bus schedules are loaded later, with
-- real data (the admin panel, or reviewed SQL run here).
-- Run it in the SQL editor of rumbo-produccion. Running it again changes
-- nothing: existing rows are kept.
-- The services must match supabase/seed.sql (scripts/lib/bootstrap.test.mjs).
-- =====================================================================

begin;

insert into public.towns (slug, name, province) values
  ('totoras', 'Totoras', 'Santa Fe')
on conflict (slug) do nothing;

insert into public.services (slug, name, icon) values
  ('dentro-del-pueblo', 'Dentro del pueblo', 'home'),
  ('larga-distancia', 'Larga distancia', 'road'),
  ('aeropuerto', 'Aeropuerto', 'plane'),
  ('viajes-compartidos', 'Viajes compartidos', 'group'),
  ('mascotas', 'Acepta mascotas', 'pet'),
  ('equipaje-grande', 'Equipaje grande', 'luggage'),
  ('accesible', 'Accesible', 'accessible')
on conflict (slug) do nothing;

commit;

select (select count(*) from public.towns where slug = 'totoras' and active)::int as towns,
       (select count(*) from public.services)::int as services;
