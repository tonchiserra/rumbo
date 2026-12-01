begin;
create extension if not exists pgtap with schema extensions;
select plan(45);

truncate public.towns, public.services, public.claim_attempts, public.bus_companies cascade;

-- a1 and a2 are passengers without a driver profile; d1..d4 own driver profiles.
insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-0000000000a1', 'pasajera@prueba.local'),
  ('30000000-0000-4000-8000-0000000000a2', 'otro@prueba.local'),
  ('30000000-0000-4000-8000-0000000000d1', 'ana@prueba.local'),
  ('30000000-0000-4000-8000-0000000000d2', 'beto@prueba.local'),
  ('30000000-0000-4000-8000-0000000000d3', 'carla@prueba.local'),
  ('30000000-0000-4000-8000-0000000000d4', 'dario@prueba.local');

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe'),
  ('10000000-0000-4000-8000-000000000002', 'otro-pueblo', 'Otro Pueblo', 'Santa Fe');

insert into public.drivers (id, town_id, user_id, slug, name, phone, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-0000000000d1', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-0000000000d1', 'ana', 'Ana', '+5493476000011', 'active', true, 'admin', now()),
  ('20000000-0000-4000-8000-0000000000d2', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-0000000000d2', 'beto', 'Beto', '+5493476000012', 'active', true, 'admin', now()),
  ('20000000-0000-4000-8000-0000000000d3', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-0000000000d3', 'carla', 'Carla', '+5493476000013', 'pending', false, 'signup', now()),
  ('20000000-0000-4000-8000-0000000000d4', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-0000000000d4', 'dario', 'Darío', '+5493476000014', 'active', true, 'admin', now());

-- ---------------------------------------------------------------------
-- Structure and privileges
-- ---------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.ride_requests'::regclass), 'ride_requests has RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.ride_request_contacts'::regclass), 'ride_request_contacts has RLS enabled');
select ok(
  not has_table_privilege('anon', 'public.ride_requests', 'SELECT')
    and not has_table_privilege('anon', 'public.ride_request_contacts', 'SELECT'),
  'anon cannot read ride requests or their contacts');
select ok(
  not has_table_privilege('authenticated', 'public.ride_requests', 'INSERT')
    and not has_table_privilege('authenticated', 'public.ride_request_contacts', 'INSERT')
    and not has_table_privilege('authenticated', 'public.ride_request_contacts', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.ride_requests', 'driver_id', 'UPDATE'),
  'signed-in users only create requests through the function and only change the status');
select ok(
  not has_function_privilege('anon', 'public.create_ride_request(uuid, text, text, integer, text, text, text)', 'EXECUTE')
    and not has_function_privilege('anon', 'public.open_ride_requests()', 'EXECUTE')
    and not has_function_privilege('anon', 'public.accept_ride_request(uuid)', 'EXECUTE'),
  'anon cannot call the ride request functions');
select ok(
  (select bool_and(p.prosecdef and p.proconfig @> array['search_path=""'])
     from pg_proc p
    where p.oid in ('public.create_ride_request(uuid, text, text, integer, text, text, text)'::regprocedure,
                    'public.open_ride_requests()'::regprocedure,
                    'public.accept_ride_request(uuid)'::regprocedure,
                    'private.broadcast_ride_request_change()'::regprocedure)),
  'the ride request functions are SECURITY DEFINER with an empty search_path');

-- ---------------------------------------------------------------------
-- A passenger requests a ride
-- ---------------------------------------------------------------------
set local role anon;
select throws_ok(
  $$select public.create_ride_request('10000000-0000-4000-8000-000000000001', 'San Martín 450', 'Hospital', 1, null, 'Anon', '+5493476000099')$$,
  '42501', null, 'anon cannot request a ride');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select lives_ok(
  $$select set_config('test.request_id',
      public.create_ride_request('10000000-0000-4000-8000-000000000001', 'San Martín 450', 'Hospital', 2, 'Llevo una valija', 'Paula', '+5493476000001')::text,
      true)$$,
  'a signed-in passenger requests a ride');
select is(
  (select status::text from public.ride_requests where id = current_setting('test.request_id')::uuid),
  'open', 'the passenger reads their request, open');
select is(
  (select user_id from public.ride_requests where id = current_setting('test.request_id')::uuid),
  '30000000-0000-4000-8000-0000000000a1'::uuid, 'the request belongs to the account of the session');
select is(
  (select expires_at from public.ride_requests where id = current_setting('test.request_id')::uuid),
  now() + interval '20 minutes', 'an open request waits 20 minutes');
select is(
  (select phone from public.ride_request_contacts where request_id = current_setting('test.request_id')::uuid),
  '+5493476000001', 'the passenger reads their own contact');
select throws_ok(
  $$select public.create_ride_request('10000000-0000-4000-8000-000000000001', 'San Martín 450', 'Terminal', 1, null, 'Paula', '+5493476000001')$$,
  '23505', null, 'one open request per account');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
select throws_ok(
  $$select public.create_ride_request('10000000-0000-4000-8000-000000000001', 'Belgrano 12', 'Hospital', 1, null, 'Otro', '3476000002')$$,
  '23514', null, 'the contact must be an Argentine mobile in E.164');
select throws_ok(
  $$select public.create_ride_request('10000000-0000-4000-8000-0000000000ff', 'Belgrano 12', 'Hospital', 1, null, 'Otro', '+5493476000002')$$,
  '22023', null, 'the town must exist');
select throws_ok(
  $$select public.create_ride_request('10000000-0000-4000-8000-000000000001', 'Belgrano 12', 'Hospital', 7, null, 'Otro', '+5493476000002')$$,
  '23514', null, 'at most 6 passengers');
select is((select count(*)::int from public.ride_requests), 0, 'another account reads no one else''s requests');
select is(public.accept_ride_request(current_setting('test.request_id')::uuid), 'forbidden', 'an account without a driver profile cannot accept');
reset role;

-- ---------------------------------------------------------------------
-- Drivers see the open requests of their town, without the contact
-- ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select is(
  (select destination from public.open_ride_requests()),
  'Hospital', 'an active, visible driver of the town sees the open request');
select is((select count(*)::int from public.ride_requests), 0, 'before accepting, the driver cannot read the row itself');
select is((select count(*)::int from public.ride_request_contacts), 0, 'before accepting, the driver cannot read the contact');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000d3","role":"authenticated"}', true);
select is((select count(*)::int from public.open_ride_requests()), 0, 'a pending driver sees no requests');
select is(public.accept_ride_request(current_setting('test.request_id')::uuid), 'forbidden', 'a pending driver cannot accept');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000d4","role":"authenticated"}', true);
select is((select count(*)::int from public.open_ride_requests()), 0, 'a driver of another town does not see the request');
select is(public.accept_ride_request(current_setting('test.request_id')::uuid), 'not-found', 'a driver of another town cannot accept it');
reset role;

-- ---------------------------------------------------------------------
-- The first driver wins
-- ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select is(public.accept_ride_request(current_setting('test.request_id')::uuid), 'accepted', 'a driver of the town accepts the request');
select is(
  (select phone from public.ride_request_contacts where request_id = current_setting('test.request_id')::uuid),
  '+5493476000001', 'the driver who accepted reads the passenger''s contact');
select is(
  (select driver_id from public.ride_requests where id = current_setting('test.request_id')::uuid),
  '20000000-0000-4000-8000-0000000000d1'::uuid, 'the request records who accepted it');
select is(public.accept_ride_request(current_setting('test.request_id')::uuid), 'accepted', 'accepting twice is harmless');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000d2","role":"authenticated"}', true);
select is(public.accept_ride_request(current_setting('test.request_id')::uuid), 'taken', 'a second driver finds it taken');
select is((select count(*)::int from public.open_ride_requests()), 0, 'an accepted request leaves the open list');
select is((select count(*)::int from public.ride_request_contacts), 0, 'the other driver never reads the contact');
reset role;

-- ---------------------------------------------------------------------
-- The passenger cancels; nobody else can
-- ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
update public.ride_requests set status = 'cancelled' where id = current_setting('test.request_id')::uuid;
reset role;
select is(
  (select status::text from public.ride_requests where id = current_setting('test.request_id')::uuid),
  'accepted', 'another account cannot cancel the request');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select throws_ok(
  $$update public.ride_requests set destination = 'Rosario' where id = current_setting('test.request_id')::uuid$$,
  '42501', null, 'the passenger cannot change the request after sending it');
update public.ride_requests set status = 'cancelled' where id = current_setting('test.request_id')::uuid;
select is(
  (select status::text from public.ride_requests where id = current_setting('test.request_id')::uuid),
  'cancelled', 'the passenger cancels their request, even after it was accepted');
select lives_ok(
  $$select set_config('test.second_id',
      public.create_ride_request('10000000-0000-4000-8000-000000000001', 'San Martín 450', 'Terminal', 1, null, 'Paula', '+5493476000001')::text,
      true)$$,
  'after cancelling, the passenger can request again');
select throws_ok(
  $$update public.ride_requests set status = 'accepted' where id = current_setting('test.second_id')::uuid$$,
  '42501', null, 'the passenger can only cancel, never accept');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select is(public.accept_ride_request(current_setting('test.request_id')::uuid), 'cancelled', 'a cancelled request cannot be accepted');
reset role;

-- ---------------------------------------------------------------------
-- Expiry, own requests and the rate limit
-- ---------------------------------------------------------------------
insert into public.ride_requests (id, town_id, user_id, origin, destination, created_at, expires_at) values
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-0000000000a2',
   'Belgrano 12', 'Escuela', now() - interval '30 minutes', now() - interval '10 minutes');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select is(public.accept_ride_request('60000000-0000-4000-8000-000000000001'), 'expired', 'an expired request cannot be accepted');
select lives_ok(
  $$select set_config('test.own_id',
      public.create_ride_request('10000000-0000-4000-8000-000000000001', 'Rivadavia 900', 'Club', 1, null, 'Ana', '+5493476000011')::text,
      true)$$,
  'a driver can request a ride too');
select is(
  (select array_agg(destination) from public.open_ride_requests()),
  array['Terminal'], 'the open list leaves out expired requests and the driver''s own');
select is(public.accept_ride_request(current_setting('test.own_id')::uuid), 'not-found', 'a driver cannot accept their own request');
reset role;

insert into public.ride_requests (town_id, user_id, origin, destination, status, expires_at)
select '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-0000000000a2', 'Belgrano 12', 'Escuela', 'cancelled', now() + interval '20 minutes'
  from generate_series(1, 6);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
select throws_ok(
  $$select public.create_ride_request('10000000-0000-4000-8000-000000000001', 'Belgrano 12', 'Hospital', 1, null, 'Otro', '+5493476000002')$$,
  '54000', null, 'at most 6 requests an hour per account');
reset role;

-- ---------------------------------------------------------------------
-- Broadcast: only the id and the status, on the town and request topics
-- ---------------------------------------------------------------------
select ok(
  exists (select 1 from realtime.messages
           where topic = 'ride-request:' || current_setting('test.request_id')
             and event = 'changed' and not private and payload ->> 'status' = 'cancelled'),
  'the passenger''s topic hears every status change');
select is(
  (select array_agg(distinct key order by key)
     from realtime.messages m, jsonb_object_keys(m.payload) as key
    where m.topic = 'ride-requests:10000000-0000-4000-8000-000000000001'),
  array['id', 'status'], 'the town topic carries only the id and the status, never addresses or contacts');

select * from finish();
rollback;
