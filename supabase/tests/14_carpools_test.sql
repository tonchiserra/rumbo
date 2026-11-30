begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

truncate public.towns, public.services, public.claim_attempts, public.bus_companies cascade;

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-00000000000a', 'vera@prueba.local'),
  ('30000000-0000-4000-8000-00000000000b', 'otro@prueba.local');

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

-- One upcoming and one past trip by Vera, loaded as the owner of the table.
insert into public.carpools (id, town_id, user_id, origin, destination, departs_at, total_seats, available_seats, contact_name, contact_phone) values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a',
   'Pueblo Prueba', 'Rosario', now() + interval '1 day', 3, 3, 'Vera', '+5493476000001'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a',
   'Pueblo Prueba', 'Rosario', now() - interval '1 day', 3, 3, 'Vera', '+5493476000001');

select ok((select relrowsecurity from pg_class where oid = 'public.carpools'::regclass), 'carpools has RLS enabled');
select throws_ok(
  $$insert into public.carpools (town_id, user_id, origin, destination, departs_at, total_seats, available_seats, contact_name, contact_phone)
    values ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'Pueblo Prueba', 'Rosario', now() + interval '1 day', 3, 3, 'Vera', '3476000001')$$,
  '23514', null, 'the contact must be an Argentine mobile in E.164');
select ok(
  not has_column_privilege('anon', 'public.carpools', 'user_id', 'SELECT'),
  'anon cannot see which account published a trip');

set local role anon;
select is((select count(*)::int from public.carpools), 1, 'anon sees only published, upcoming trips');
select is((select contact_phone from public.carpools), '+5493476000001', 'anon sees the contact of a published trip');
select throws_ok(
  $$insert into public.carpools (town_id, origin, destination, departs_at, total_seats, available_seats, contact_name, contact_phone)
    values ('10000000-0000-4000-8000-000000000001', 'Pueblo Prueba', 'Rosario', now() + interval '1 day', 2, 2, 'Anon', '+5493476000009')$$,
  '42501', null, 'anon cannot publish');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.carpools (town_id, origin, destination, departs_at, total_seats, available_seats, contact_name, contact_phone)
    values ('10000000-0000-4000-8000-000000000001', 'Pueblo Prueba', 'Cañada de Gómez', now() + interval '2 days', 2, 2, 'Otro', '+5493476000002')$$,
  'a signed-in user publishes a trip, owned by them');
select is(
  (select user_id from public.carpools where destination = 'Cañada de Gómez'),
  '30000000-0000-4000-8000-00000000000b'::uuid, 'the owner comes from the session');
select throws_ok(
  $$insert into public.carpools (town_id, user_id, origin, destination, departs_at, total_seats, available_seats, contact_name, contact_phone)
    values ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'Pueblo Prueba', 'Rosario', now() + interval '1 day', 2, 2, 'Falso', '+5493476000003')$$,
  '42501', null, 'nobody publishes in the name of another account');
select throws_ok(
  $$insert into public.carpools (town_id, origin, destination, departs_at, total_seats, available_seats, contact_name, contact_phone)
    values ('10000000-0000-4000-8000-000000000001', 'Pueblo Prueba', 'Rosario', now() - interval '1 hour', 2, 2, 'Otro', '+5493476000002')$$,
  '42501', null, 'a trip in the past cannot be published');
update public.carpools set status = 'cancelled' where id = '50000000-0000-4000-8000-000000000001';
reset role;
select is(
  (select status::text from public.carpools where id = '50000000-0000-4000-8000-000000000001'),
  'published', 'another user cannot cancel a trip they do not own');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select throws_ok(
  $$update public.carpools set contact_phone = '+5493476000999' where destination = 'Cañada de Gómez'$$,
  '42501', null, 'the contact cannot be changed after publishing');
select lives_ok(
  $$update public.carpools set available_seats = 1 where destination = 'Cañada de Gómez'$$,
  'the owner updates the available seats');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.carpools where user_id = '30000000-0000-4000-8000-00000000000a'),
  2, 'the owner also sees their past trips');
reset role;

select * from finish();
rollback;
