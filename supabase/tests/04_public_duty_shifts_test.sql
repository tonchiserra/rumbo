begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

truncate public.towns, public.services, public.claim_attempts cascade;

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.drivers (id, town_id, slug, name, phone, photo_path, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'vera', 'Vera Visible', '+5493476000001', 'v/photo.webp', 'active', true, 'admin', now()),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'omar', 'Omar Oculto', '+5493476000002', 'o/photo.webp', 'active', false, 'admin', null),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'sara', 'Sara Suspendida', '+5493476000003', null, 'suspended', true, 'admin', now());

insert into public.duty_shifts (town_id, date, period, driver_id) values
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'day', '20000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'night', '20000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000001', '2026-12-02', 'day', '20000000-0000-4000-8000-000000000003');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is((select count(*)::int from public.public_duty_shifts('pueblo-prueba', '2026-12-01', '2026-12-02')), 2,
  'suspended drivers do not show up in the duty shifts');
select results_eq($$select name from public.public_duty_shifts('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['Vera Visible', 'Omar Oculto'], 'ordered by date and period');
select results_eq($$select coalesce(slug, '-') from public.public_duty_shifts('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['vera', '-'], 'the slug is only exposed when the profile is visible');
select results_eq($$select coalesce(photo_path, '-') from public.public_duty_shifts('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['v/photo.webp', '-'], 'the photo is only exposed when the profile is visible');
select results_eq(
  $$select phone from public.public_duty_shifts('pueblo-prueba', '2026-12-01', '2026-12-02') where period = 'night'$$,
  array['+5493476000002'], 'the phone of the driver on duty is always shown');
select throws_ok($$select date from public.public_duty_shifts('pueblo-prueba', '2026-01-01', '2026-12-31')$$,
  '22023', null, 'the maximum range is 62 days');
select throws_ok($$select date from public.public_duty_shifts('pueblo-prueba', '2026-12-02', '2026-12-01')$$,
  '22023', null, 'the end date cannot be before the start date');
select is((select count(*)::int from public.public_duty_shifts('otro-pueblo', '2026-12-01', '2026-12-02')), 0,
  'an unknown town returns no duty shifts');
select results_eq($$select slug from public.drivers order by slug$$, array['vera'],
  'the function does not open up the drivers table');

select * from finish();
rollback;
