begin;
create extension if not exists pgtap with schema extensions;
select plan(53);

-- =====================================================================
-- Fixtures
--   Ana:   active and visible (user ...0a)
--   Beto:  active but hidden, no consent (user ...0b)
--   Carla: pending, no account
--   Darío: suspended (user ...0d)
--   User ...0e: no driver (signs up during the test)
--   User ...0f: admin
-- =====================================================================
truncate public.towns, public.services, public.claim_attempts cascade;

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local'),
  ('30000000-0000-4000-8000-00000000000b', 'beto@prueba.local'),
  ('30000000-0000-4000-8000-00000000000d', 'dario@prueba.local'),
  ('30000000-0000-4000-8000-00000000000e', 'nuevo@prueba.local'),
  ('30000000-0000-4000-8000-00000000000f', 'admin@prueba.local');

update public.profiles set role = 'admin' where id = '30000000-0000-4000-8000-00000000000f';

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.drivers (id, town_id, user_id, slug, name, phone, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana Visible', '+5493476000001', 'active', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000b', 'beto', 'Beto Oculto', '+5493476000002', 'active', false, 'admin', null),
  ('20000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000001', null, 'carla', 'Carla Pendiente', '+5493476000003', 'pending', false, 'signup', now()),
  ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000d', 'dario', 'Dario Suspendido', '+5493476000004', 'suspended', true, 'admin', now());

insert into public.services (id, slug, name) values
  ('40000000-0000-4000-8000-000000000001', 'aeropuerto', 'Aeropuerto'),
  ('40000000-0000-4000-8000-000000000002', 'mascotas', 'Mascotas');

insert into public.driver_services (driver_id, service_id) values
  ('20000000-0000-4000-8000-00000000000a', '40000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-00000000000b', '40000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-00000000000d', '40000000-0000-4000-8000-000000000001');

insert into public.destinations (id, town_id, name) values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Aeropuerto');

insert into public.fares (town_id, destination_id, driver_id, price) values
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 20000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 22000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 21000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000d', 19000);

insert into public.shared_rides (id, town_id, driver_id, origin, destination, departs_at, total_seats, available_seats, price_per_person, status) values
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'published'),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() - interval '1 day', 4, 3, 12000, 'published'),
  ('60000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '2 days', 4, 3, 12000, 'cancelled'),
  ('60000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'published'),
  ('60000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000d', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'published');

insert into public.availabilities (driver_id, town_id, available_until) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours'),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours'),
  ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours');

insert into public.duty_shifts (town_id, date, period, driver_id) values
  ('10000000-0000-4000-8000-000000000001', current_date, 'day', '20000000-0000-4000-8000-00000000000b');

-- =====================================================================
-- Anonymous (16)
-- =====================================================================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select results_eq($$select slug from public.drivers order by slug$$, array['ana'],
  'anon only sees active and visible drivers');
select throws_ok($$select user_id from public.drivers$$, '42501', null,
  'anon cannot read user_id');
select results_eq($$select driver_id from public.driver_services$$,
  array['20000000-0000-4000-8000-00000000000a']::uuid[],
  'anon only sees services of visible drivers');
select results_eq($$select coalesce(driver_id::text, 'base') from public.fares order by 1$$,
  array['20000000-0000-4000-8000-00000000000a', 'base'],
  'anon sees the base fare and the fares of visible drivers');
select results_eq($$select id from public.shared_rides$$,
  array['60000000-0000-4000-8000-000000000001']::uuid[],
  'anon only sees published, upcoming rides of visible drivers');
select results_eq($$select driver_id from public.availabilities$$,
  array['20000000-0000-4000-8000-00000000000a']::uuid[],
  'anon only sees availabilities of visible drivers');
select is((select count(*)::int from public.duty_shifts), 1, 'anon can read duty shifts');
select is((select count(*)::int from public.towns), 1, 'anon can read towns');
select is((select count(*)::int from public.destinations), 2, 'anon can read destinations');
select is((select count(*)::int from public.services), 2, 'anon can read services');
select throws_ok(
  $$insert into public.drivers (town_id, slug, name, phone)
    values ('10000000-0000-4000-8000-000000000001', 'equis', 'Equis', '+5493476000099')$$,
  '42501', null, 'anon cannot create drivers');
select throws_ok($$update public.destinations set name = 'Hacked'$$, '42501', null,
  'anon cannot edit destinations');
select throws_ok($$select id from public.profiles$$, '42501', null, 'anon cannot read profiles');
select throws_ok($$select id from public.invitations$$, '42501', null, 'anon cannot read invitations');
select throws_ok($$select id from public.claim_attempts$$, '42501', null, 'anon cannot read claim attempts');
select throws_ok(
  $$insert into public.availabilities (driver_id, town_id, available_until)
    values ('20000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000001', now())$$,
  '42501', null, 'anon cannot create availabilities');

-- =====================================================================
-- Ana, active driver (18)
-- =====================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select results_eq($$select slug from public.drivers order by slug$$, array['ana'],
  'Ana sees the public drivers (herself included)');
select lives_ok($$update public.drivers set bio = 'Hola, soy Ana' where id = '20000000-0000-4000-8000-00000000000a'$$,
  'Ana edits her bio');
select results_eq($$select bio from public.drivers where id = '20000000-0000-4000-8000-00000000000a'$$,
  array['Hola, soy Ana'], 'the bio was saved');

-- RLS filters the row out: 0 rows affected, no error. Checked at the end.
update public.drivers set bio = 'pirate' where id = '20000000-0000-4000-8000-00000000000b';

select throws_ok($$update public.drivers set status = 'pending' where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana cannot change her status');
select throws_ok($$update public.drivers set visible = false where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana cannot change her visibility');
select throws_ok($$update public.drivers set slug = 'ana-2' where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana cannot change her slug');
select lives_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000a', 30000)$$,
  'Ana creates her own fare');
select throws_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000b', 30000)$$,
  '42501', null, 'Ana cannot create fares for Beto');
select throws_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', null, 30000)$$,
  '42501', null, 'Ana cannot create base fares');
select lives_ok(
  $$insert into public.shared_rides (town_id, driver_id, origin, destination, departs_at, total_seats, available_seats, price_per_person)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '3 days', 4, 4, 12000)$$,
  'Ana publishes a ride');
select throws_ok(
  $$insert into public.shared_rides (town_id, driver_id, origin, destination, departs_at, total_seats, available_seats, price_per_person)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 'Totoras', 'Rosario', now() + interval '3 days', 4, 4, 12000)$$,
  '42501', null, 'Ana cannot publish rides for Beto');
select lives_ok(
  $$insert into public.availabilities (driver_id, town_id, available_until)
    values ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '1 hour')
    on conflict (driver_id) do update set available_until = excluded.available_until$$,
  'Ana updates her availability');
select lives_ok($$delete from public.availabilities where driver_id = '20000000-0000-4000-8000-00000000000a'$$,
  'Ana stops being available');
select throws_ok(
  $$insert into public.duty_shifts (town_id, date, period, driver_id)
    values ('10000000-0000-4000-8000-000000000001', current_date, 'night', '20000000-0000-4000-8000-00000000000a')$$,
  '42501', null, 'Ana cannot add duty shifts');
select is((select count(*)::int from public.profiles), 1, 'Ana only sees her own profile');
select throws_ok($$update public.profiles set role = 'admin' where id = '30000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana cannot make herself admin');
select lives_ok(
  $$insert into public.driver_services (driver_id, service_id)
    values ('20000000-0000-4000-8000-00000000000a', '40000000-0000-4000-8000-000000000002')$$,
  'Ana adds a service of her own');
select throws_ok(
  $$insert into public.driver_services (driver_id, service_id)
    values ('20000000-0000-4000-8000-00000000000b', '40000000-0000-4000-8000-000000000002')$$,
  '42501', null, 'Ana cannot add services to Beto');

-- =====================================================================
-- Darío, suspended (3)
-- =====================================================================
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000d","role":"authenticated"}', true);

select results_eq($$select slug from public.drivers order by slug$$, array['ana', 'dario'],
  'a suspended driver sees their own profile');

-- RLS filters the row out: 0 rows affected. Checked at the end.
update public.drivers set bio = 'attempt' where id = '20000000-0000-4000-8000-00000000000d';

select throws_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000d', 30000)$$,
  '42501', null, 'a suspended driver cannot create fares');
select throws_ok(
  $$insert into public.availabilities (driver_id, town_id, available_until)
    values ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', now() + interval '1 hour')$$,
  '42501', null, 'a suspended driver cannot mark themselves available');

-- =====================================================================
-- New user who signs up as a driver (3)
-- =====================================================================
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000e","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.drivers (town_id, slug, name, phone, status, visible, source)
    values ('10000000-0000-4000-8000-000000000001', 'nuevo', 'Nuevo Conductor', '+5493476000005', 'active', true, 'admin')$$,
  'a new user can sign up');
select results_eq(
  $$select status::text || '/' || visible::text || '/' || source::text || '/' ||
           (user_id = '30000000-0000-4000-8000-00000000000e')::text
      from public.drivers where slug = 'nuevo'$$,
  array['pending/false/signup/true'],
  'the signup stays pending, hidden and owned by the user even if they try otherwise');
select throws_ok(
  $$insert into public.drivers (town_id, slug, name, phone)
    values ('10000000-0000-4000-8000-000000000001', 'nuevo-2', 'Otro Más', '+5493476000006')$$,
  '23505', null, 'a user cannot have two driver profiles');

-- =====================================================================
-- Checks as postgres (2)
-- =====================================================================
reset role;

select is((select bio from public.drivers where id = '20000000-0000-4000-8000-00000000000b'), null::text,
  'Ana could not edit Beto');
select is((select bio from public.drivers where id = '20000000-0000-4000-8000-00000000000d'), null::text,
  'a suspended driver cannot edit their profile');

-- =====================================================================
-- Admin (11)
-- =====================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);

select results_eq($$select slug from public.drivers order by slug$$,
  array['ana', 'beto', 'carla', 'dario', 'nuevo'], 'the admin sees every driver');
select lives_ok($$update public.drivers set status = 'active', visible = true where id = '20000000-0000-4000-8000-00000000000c'$$,
  'the admin approves a pending driver');
select lives_ok($$update public.drivers set slug = 'ana-v' where id = '20000000-0000-4000-8000-00000000000a'$$,
  'the admin can change admin-managed fields');
select lives_ok(
  $$insert into public.duty_shifts (town_id, date, period, driver_id)
    values ('10000000-0000-4000-8000-000000000001', current_date, 'night', '20000000-0000-4000-8000-00000000000a')$$,
  'the admin adds duty shifts');
select lives_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', null, 25000)$$,
  'the admin adds the base fare');
select lives_ok(
  $$insert into public.destinations (town_id, name) values ('10000000-0000-4000-8000-000000000001', 'Cañada de Gómez')$$,
  'the admin creates destinations');
-- Only this test's users: the seed's E2E users (auth.users is not truncated) also have profiles.
select is((select count(*)::int from public.profiles where id::text like '30000000-0000-4000-8000-%'), 5, 'the admin sees every profile');
select lives_ok($$select id from public.invitations$$, 'the admin can read invitations');
select throws_ok($$update public.profiles set role = 'driver' where id = '30000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'roles are only changed through SQL, not even by the admin');
select lives_ok(
  $$insert into public.drivers (town_id, slug, name, phone, status, visible, source)
    values ('10000000-0000-4000-8000-000000000001', 'cargado', 'Cargado Por Admin', '+5493476000007', 'active', false, 'admin')$$,
  'the admin adds a driver without an account');
select results_eq(
  $$select coalesce(user_id::text, 'no-account') || '/' || source::text from public.drivers where slug = 'cargado'$$,
  array['no-account/admin'], 'the trigger does not overwrite the data the admin enters');

select * from finish();
rollback;
