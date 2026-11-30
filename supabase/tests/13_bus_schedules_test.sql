begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

truncate public.towns, public.services, public.claim_attempts, public.bus_companies cascade;

insert into auth.users (id, email) values ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local');

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

-- Loaded as the table owner, the way the admin does it with SQL.
insert into public.bus_companies (id, name) values ('40000000-0000-4000-8000-000000000001', 'Expreso Prueba');
insert into public.bus_stops (id, name, locality, town_id) values
  ('41000000-0000-4000-8000-000000000001', 'Terminal de Pueblo Prueba', 'Pueblo Prueba', '10000000-0000-4000-8000-000000000001'),
  ('41000000-0000-4000-8000-000000000002', 'Terminal de Rosario', 'Rosario', null);
insert into public.bus_trips (id, company_id, service_days) values
  ('42000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', array['weekday']::public.bus_service_day[]);
insert into public.bus_trip_stops (trip_id, stop_sequence, stop_id, departs_at) values
  ('42000000-0000-4000-8000-000000000001', 1, '41000000-0000-4000-8000-000000000001', '06:00'),
  ('42000000-0000-4000-8000-000000000001', 2, '41000000-0000-4000-8000-000000000002', '07:30');
insert into public.holidays (date, name) values ('2026-12-25', 'Navidad');

select ok(
  (select bool_and(relrowsecurity) from pg_class
    where oid in ('public.bus_companies'::regclass, 'public.bus_stops'::regclass, 'public.bus_trips'::regclass,
                  'public.bus_trip_stops'::regclass, 'public.holidays'::regclass)),
  'every bus schedule table has RLS enabled');

select throws_ok(
  $$insert into public.bus_trips (company_id, service_days)
    values ('40000000-0000-4000-8000-000000000001', '{}'::public.bus_service_day[])$$,
  '23514', null, 'a trip runs on at least one day type');
select throws_ok(
  $$insert into public.bus_trips (company_id, service_days, valid_from, valid_until)
    values ('40000000-0000-4000-8000-000000000001', array['sunday']::public.bus_service_day[], '2026-12-31', '2026-12-01')$$,
  '23514', null, 'a season cannot end before it starts');
select throws_ok(
  $$insert into public.bus_trip_stops (trip_id, stop_sequence, stop_id, departs_at, day_offset)
    values ('42000000-0000-4000-8000-000000000001', 3, '41000000-0000-4000-8000-000000000002', '01:00', 2)$$,
  '23514', null, 'a stop is at most one day after the start');
select throws_ok(
  $$insert into public.holidays (date, name) values ('2026-12-25', 'Otra Navidad')$$,
  '23505', null, 'a national holiday is loaded once per date');
select throws_ok(
  $$delete from public.bus_stops where id = '41000000-0000-4000-8000-000000000002'$$,
  '23503', null, 'a stop used by a trip cannot be deleted');

set local role anon;

select is((select count(*)::int from public.bus_trip_stops), 2, 'anon reads the stops of a trip');
select is(
  (select c.name from public.bus_trips t join public.bus_companies c on c.id = t.company_id),
  'Expreso Prueba', 'anon reads trips and their company');
select is((select count(*)::int from public.holidays), 1, 'anon reads the holidays');
select throws_ok(
  $$insert into public.bus_companies (name) values ('Otra empresa')$$,
  '42501', null, 'anon cannot load schedules');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select throws_ok(
  $$update public.bus_trip_stops set departs_at = '06:30'$$,
  '42501', null, 'a signed-in user cannot change schedules');
select throws_ok(
  $$insert into public.holidays (date, name) values ('2026-12-24', 'Nochebuena')$$,
  '42501', null, 'a signed-in user cannot add holidays');

reset role;

select * from finish();
rollback;
