begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

truncate public.towns, public.services, public.claim_attempts cascade;

insert into auth.users (id, email) values ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local');

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.drivers (id, town_id, user_id, slug, name, phone, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana', '+5493476000001', 'active', true, 'admin', now());

select has_trigger('public', 'availabilities', 'availabilities_limit_window', 'availabilities has the 12-hour trigger');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.availabilities (driver_id, town_id, available_until)
    values ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '12 hours')$$,
  'a driver can be available for exactly 12 hours');
select throws_ok(
  $$update public.availabilities set available_until = now() + interval '13 hours'
     where driver_id = '20000000-0000-4000-8000-00000000000a'$$,
  '23514', null, 'a driver cannot extend it past 12 hours');
select throws_ok(
  $$insert into public.availabilities (driver_id, town_id, available_until)
    values ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '2 days')
    on conflict (driver_id) do update set available_until = excluded.available_until$$,
  '23514', null, 'the upsert of the dashboard is limited too');
select lives_ok(
  $$update public.availabilities set available_until = now() + interval '1 hour'
     where driver_id = '20000000-0000-4000-8000-00000000000a'$$,
  'shortening it works');

reset role;
select throws_ok(
  $$update public.availabilities set available_until = now() + interval '1 day'
     where driver_id = '20000000-0000-4000-8000-00000000000a'$$,
  '23514', null, 'the limit also applies to the admin, the seed and the scripts');

select * from finish();
rollback;
