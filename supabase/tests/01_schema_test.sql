begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Tables -----------------------------------------------------------------
select has_table('public', 'towns', 'towns exists');
select has_table('public', 'profiles', 'profiles exists');
select has_table('public', 'drivers', 'drivers exists');
select has_table('public', 'services', 'services exists');
select has_table('public', 'driver_services', 'driver_services exists');
select has_table('public', 'duty_shifts', 'duty_shifts exists');
select has_table('public', 'destinations', 'destinations exists');
select has_table('public', 'fares', 'fares exists');
select has_table('public', 'shared_rides', 'shared_rides exists');
select has_table('public', 'availabilities', 'availabilities exists');
select has_table('public', 'invitations', 'invitations exists');
select has_table('public', 'claim_attempts', 'claim_attempts exists');

select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'every table in public has RLS enabled'
);

-- Fixtures (discarded by the rollback) -----------------------------------
truncate public.towns, public.services, public.claim_attempts cascade;

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-uno', 'Pueblo Uno', 'Santa Fe'),
  ('10000000-0000-4000-8000-000000000002', 'pueblo-dos', 'Pueblo Dos', 'Santa Fe');

insert into public.drivers (id, town_id, slug, name, phone, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'uno', 'Conductor Uno', '+5493476000001', 'active', true, 'admin', now()),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'dos', 'Conductor Dos', '+5493476000002', 'active', true, 'admin', now());

insert into public.destinations (id, town_id, name) values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario');

insert into public.fares (town_id, destination_id, driver_id, price) values
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 1000);

insert into public.duty_shifts (town_id, date, period, driver_id) values
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'day', '20000000-0000-4000-8000-000000000001');

-- Constraints ------------------------------------------------------------
select throws_ok(
  $$insert into public.towns (slug, name, province, day_shift_start, night_shift_start)
    values ('mal-orden', 'Mal Orden', 'Santa Fe', '22:00', '06:00')$$,
  '23514', null, 'the day shift must start before the night shift'
);

select throws_ok(
  $$insert into public.drivers (town_id, slug, name, phone, source)
    values ('10000000-0000-4000-8000-000000000001', 'sin-mas', 'Sin Más', '3476656875', 'admin')$$,
  '23514', null, 'the phone must be in E.164 format'
);

select throws_ok(
  $$insert into public.drivers (town_id, slug, name, phone, visible, source)
    values ('10000000-0000-4000-8000-000000000001', 'sin-consentimiento', 'Sin Consentimiento', '+5493476000009', true, 'admin')$$,
  '23514', null, 'a visible driver requires consent'
);

select throws_ok(
  $$insert into public.duty_shifts (town_id, date, period, driver_id)
    values ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'day', '20000000-0000-4000-8000-000000000001')$$,
  '23505', null, 'only one driver per town, date and period'
);

select throws_ok(
  $$insert into public.duty_shifts (town_id, date, period, driver_id)
    values ('10000000-0000-4000-8000-000000000001', '2026-12-02', 'day', '20000000-0000-4000-8000-000000000002')$$,
  '23503', null, 'the shift driver must belong to the same town'
);

select throws_ok(
  $$insert into public.fares (town_id, destination_id, driver_id, price)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 2000)$$,
  '23505', null, 'only one base fare per destination'
);

select throws_ok(
  $$insert into public.shared_rides
      (town_id, driver_id, origin, destination, departs_at, total_seats, available_seats, price_per_person)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
            'Totoras', 'Rosario', now() + interval '1 day', 3, 4, 1000)$$,
  '23514', null, 'available seats cannot exceed total seats'
);

-- Automatic profile ------------------------------------------------------
insert into auth.users (id, email) values ('30000000-0000-4000-8000-000000000001', 'nuevo@prueba.local');

select results_eq(
  $$select role::text from public.profiles where id = '30000000-0000-4000-8000-000000000001'$$,
  array['driver'],
  'creating a user creates their profile with the driver role'
);

select * from finish();
rollback;
