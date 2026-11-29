begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

-- =====================================================================
-- The admin Server Actions (plan 4) send these statements through
-- PostgREST with the admin's session. This file pins them under RLS.
--   Ana:   active and visible driver (user ...0a)
--   Beto:  loaded by the admin, hidden, no consent, no account
--   Carla: pending signup (user ...0c), with a service and a photo
--   Darío: suspended, still holds a duty shift
--   User ...0f: admin
-- =====================================================================
truncate public.towns, public.services, public.claim_attempts cascade;

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local'),
  ('30000000-0000-4000-8000-00000000000c', 'carla@prueba.local'),
  ('30000000-0000-4000-8000-00000000000f', 'admin@prueba.local');

update public.profiles set role = 'admin' where id = '30000000-0000-4000-8000-00000000000f';

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.drivers (id, town_id, user_id, slug, name, phone, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana Visible', '+5493476000001', 'active', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', null, 'beto', 'Beto Cargado', '+5493476000002', 'active', false, 'admin', null),
  ('20000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000c', 'carla', 'Carla Pendiente', '+5493476000003', 'pending', false, 'signup', now()),
  ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', null, 'dario', 'Dario Suspendido', '+5493476000004', 'suspended', false, 'admin', null);

insert into public.services (id, slug, name) values
  ('40000000-0000-4000-8000-000000000001', 'aeropuerto', 'Aeropuerto');

insert into public.driver_services (driver_id, service_id) values
  ('20000000-0000-4000-8000-00000000000c', '40000000-0000-4000-8000-000000000001');

insert into public.destinations (id, town_id, name, sort_order) values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario', 1),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Aeropuerto', 2);

insert into public.fares (town_id, destination_id, driver_id, price) values
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 1000);

insert into public.duty_shifts (town_id, date, period, driver_id) values
  ('10000000-0000-4000-8000-000000000001', '2027-04-01', 'day', '20000000-0000-4000-8000-00000000000d');

insert into public.availabilities (driver_id, town_id, available_until) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '1 hour');

insert into storage.objects (bucket_id, name) values
  ('driver-photos', '20000000-0000-4000-8000-00000000000c/photo.webp');

-- =====================================================================
-- Ana, a driver, cannot do what the admin does (3)
-- =====================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select throws_ok(
  $$insert into public.duty_shifts (town_id, date, period, driver_id)
    values ('10000000-0000-4000-8000-000000000001', '2027-03-05', 'day', '20000000-0000-4000-8000-00000000000a')
    on conflict (town_id, date, period) do update set driver_id = excluded.driver_id$$,
  '42501', null, 'a driver cannot assign duty shifts');
select throws_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', null, 3000)
    on conflict (destination_id, driver_id) do update set price = excluded.price$$,
  '42501', null, 'a driver cannot set base fares');

-- RLS filters these out: 0 rows, no error. Checked as postgres below.
update public.destinations set sort_order = 9 where id = '50000000-0000-4000-8000-000000000001';
delete from public.drivers where id = '20000000-0000-4000-8000-00000000000c';

select is(
  (select count(*)::int from storage.objects
    where bucket_id = 'driver-photos' and name like '20000000-0000-4000-8000-00000000000c/%'),
  0, 'a driver cannot see the photos of another signup');

-- =====================================================================
-- Checks as postgres (2)
-- =====================================================================
reset role;

select is((select sort_order::int from public.destinations where id = '50000000-0000-4000-8000-000000000001'), 1,
  'a driver cannot reorder destinations');
select ok(exists (select 1 from public.drivers where id = '20000000-0000-4000-8000-00000000000c'),
  'a driver cannot delete a signup');

-- =====================================================================
-- Admin (23)
-- =====================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);

-- Duty grid: assign, reassign and clear a slot (assignDutyShift)
select lives_ok(
  $$insert into public.duty_shifts (town_id, date, period, driver_id)
    values ('10000000-0000-4000-8000-000000000001', '2027-03-02', 'night', '20000000-0000-4000-8000-00000000000a')
    on conflict (town_id, date, period) do update set driver_id = excluded.driver_id$$,
  'the admin assigns a driver to an empty slot');
select lives_ok(
  $$insert into public.duty_shifts (town_id, date, period, driver_id)
    values ('10000000-0000-4000-8000-000000000001', '2027-03-02', 'night', '20000000-0000-4000-8000-00000000000b')
    on conflict (town_id, date, period) do update set driver_id = excluded.driver_id$$,
  'the admin reassigns the slot in one statement');
select results_eq(
  $$select driver_id from public.duty_shifts where date = '2027-03-02' and period = 'night'$$,
  array['20000000-0000-4000-8000-00000000000b']::uuid[],
  'the slot keeps a single row, with the new driver');
select lives_ok(
  $$delete from public.duty_shifts
     where town_id = '10000000-0000-4000-8000-000000000001' and date = '2027-03-02' and period = 'night'$$,
  'the admin clears a slot');
select is((select count(*)::int from public.duty_shifts where date = '2027-03-02'), 0, 'the cleared slot has no row');

-- "Copiar mes anterior": one bulk statement that never overwrites (copyPreviousMonthShifts)
insert into public.duty_shifts (town_id, date, period, driver_id) values
  ('10000000-0000-4000-8000-000000000001', '2027-03-29', 'day', '20000000-0000-4000-8000-00000000000b');

select lives_ok(
  $$insert into public.duty_shifts (town_id, date, period, driver_id) values
      ('10000000-0000-4000-8000-000000000001', '2027-03-29', 'day', '20000000-0000-4000-8000-00000000000a'),
      ('10000000-0000-4000-8000-000000000001', '2027-03-29', 'night', '20000000-0000-4000-8000-00000000000a')
    on conflict (town_id, date, period) do nothing$$,
  'the admin copies shifts in bulk');
select results_eq(
  $$select s.period::text || '/' || d.slug
      from public.duty_shifts s join public.drivers d on d.id = s.driver_id
     where s.date = '2027-03-29' order by s.period$$,
  array['day/beto', 'night/ana'],
  'the copy fills the empty slot and keeps the one already loaded');

-- Base fare (saveBaseFare, removeBaseFare)
select lives_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 5000)
    on conflict (destination_id, driver_id) do update set price = excluded.price$$,
  'the admin replaces a base fare with an upsert');
select results_eq(
  $$select count(*)::text || '/' || max(price)::text
      from public.fares where destination_id = '50000000-0000-4000-8000-000000000001' and driver_id is null$$,
  array['1/5000'],
  'fares_unique treats the null driver as equal: there is still one base fare');
select lives_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', null, 7000)
    on conflict (destination_id, driver_id) do update set price = excluded.price$$,
  'the same upsert creates the base fare of a destination without one');
select lives_ok(
  $$delete from public.fares
     where town_id = '10000000-0000-4000-8000-000000000001'
       and destination_id = '50000000-0000-4000-8000-000000000002' and driver_id is null$$,
  'the admin removes a base fare');
select is((select count(*)::int from public.fares where driver_id is null), 1, 'removing a base fare leaves the others');

-- Destinations (moveDestination, renameDestination)
select lives_ok(
  $$insert into public.destinations (id, town_id, name, sort_order) values
      ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario', 2),
      ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Aeropuerto', 1)
    on conflict (id) do update
      set town_id = excluded.town_id, name = excluded.name, sort_order = excluded.sort_order$$,
  'the admin reorders the destinations with one upsert');
select results_eq($$select name from public.destinations order by sort_order$$, array['Aeropuerto', 'Rosario'],
  'the new order is saved');
select throws_ok(
  $$update public.destinations set name = 'Rosario' where id = '50000000-0000-4000-8000-000000000002'$$,
  '23505', null, 'two destinations of a town cannot share a name');

-- Drivers (recordDriverConsent, suspendDriver, rejectDriver)
select throws_ok(
  $$update public.drivers set visible = true where id = '20000000-0000-4000-8000-00000000000b'$$,
  '23514', null, 'not even the admin can show a driver without consent');
select lives_ok(
  $$update public.drivers set consented_at = now(), visible = true where id = '20000000-0000-4000-8000-00000000000b'$$,
  'the admin records the consent and shows the driver');
select lives_ok(
  $$delete from public.availabilities where driver_id = '20000000-0000-4000-8000-00000000000a'$$,
  'the admin drops the availability of a driver before suspending them');
select lives_ok(
  $$update public.drivers set status = 'suspended' where id = '20000000-0000-4000-8000-00000000000a'$$,
  'the admin suspends a driver');
select is(
  (select count(*)::int from storage.objects
    where bucket_id = 'driver-photos' and name like '20000000-0000-4000-8000-00000000000c/%'),
  1, 'the admin sees the photos of a pending signup');
select lives_ok(
  $$delete from public.drivers where id = '20000000-0000-4000-8000-00000000000c' and status = 'pending'$$,
  'the admin rejects a pending signup');
select is((select count(*)::int from public.driver_services where driver_id = '20000000-0000-4000-8000-00000000000c'), 0,
  'the services of a rejected signup go with it');
select throws_ok(
  $$delete from public.drivers where id = '20000000-0000-4000-8000-00000000000d'$$,
  '23503', null, 'a driver with duty shifts cannot be deleted');

select * from finish();
rollback;
