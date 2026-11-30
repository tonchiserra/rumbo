begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

truncate public.towns, public.services, public.claim_attempts cascade;

insert into auth.users (id, email) values ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local');

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe'),
  ('10000000-0000-4000-8000-000000000002', 'otro-pueblo', 'Otro Pueblo', 'Santa Fe');

insert into public.drivers (id, town_id, user_id, slug, name, phone, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana', '+5493476000001', 'active', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', null, 'beto', 'Beto', '+5493476000002', 'active', false, 'admin', null),
  ('20000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000001', null, 'carla', 'Carla', '+5493476000003', 'suspended', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000002', null, 'dario', 'Darío', '+5493476000004', 'active', true, 'admin', now());

-- Loaded as the table owner, the way the development seed does it.
insert into public.driver_ratings (driver_id, score) values
  ('20000000-0000-4000-8000-00000000000a', 5),
  ('20000000-0000-4000-8000-00000000000a', 4),
  ('20000000-0000-4000-8000-00000000000a', 4),
  ('20000000-0000-4000-8000-00000000000b', 1),
  ('20000000-0000-4000-8000-00000000000c', 2),
  ('20000000-0000-4000-8000-00000000000d', 3);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.driver_ratings'::regclass),
  'driver_ratings has RLS enabled');

select throws_ok(
  $$insert into public.driver_ratings (driver_id, score) values ('20000000-0000-4000-8000-00000000000a', 6)$$,
  '23514', null, 'a score above 5 is rejected');
select throws_ok(
  $$insert into public.driver_ratings (driver_id, score) values ('20000000-0000-4000-8000-00000000000a', 0)$$,
  '23514', null, 'a score below 1 is rejected');

select ok(
  (select not p.prosecdef and p.proconfig @> array['search_path=""']
     from pg_proc p where p.oid = 'public.driver_rating_summaries(uuid)'::regprocedure),
  'the summary runs as the caller, with an empty search_path');

select ok(
  has_column_privilege('anon', 'public.driver_ratings', 'score', 'SELECT')
    and not has_column_privilege('anon', 'public.driver_ratings', 'id', 'SELECT')
    and not has_column_privilege('anon', 'public.driver_ratings', 'created_at', 'SELECT'),
  'anon reads only driver_id and score');

set local role anon;

select results_eq(
  $$select driver_id, average_score, rating_count
      from public.driver_rating_summaries('10000000-0000-4000-8000-000000000001')$$,
  $$values ('20000000-0000-4000-8000-00000000000a'::uuid, 4.3::numeric, 3)$$,
  'anon gets the average (one decimal) and count of active visible drivers of the town only');

select is(
  (select count(*)::int from public.driver_ratings),
  4,
  'anon reads the rows of active visible drivers only (both towns)');

select throws_ok(
  $$insert into public.driver_ratings (driver_id, score) values ('20000000-0000-4000-8000-00000000000a', 5)$$,
  '42501', null, 'anon cannot rate');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select throws_ok(
  $$insert into public.driver_ratings (driver_id, score) values ('20000000-0000-4000-8000-00000000000a', 5)$$,
  '42501', null, 'a signed-in user cannot rate yet (stage 2)');
select throws_ok(
  $$delete from public.driver_ratings$$,
  '42501', null, 'a signed-in driver cannot delete ratings, not even their own');

reset role;

select * from finish();
rollback;
