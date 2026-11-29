begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

truncate public.towns, public.services, public.claim_attempts cascade;

insert into auth.users (id, email) values ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local');

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.drivers (id, town_id, user_id, slug, name, phone, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana', '+5493476000001', 'active', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', null, 'beto', 'Beto', '+5493476000002', 'active', false, 'admin', null);

select results_eq(
  $$select public::text || '/' || file_size_limit::text from storage.buckets where id = 'driver-photos'$$,
  array['true/2097152'], 'the photo bucket is public and limited to 2 MB');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('driver-photos', '20000000-0000-4000-8000-00000000000a/photo.webp')$$,
  'Ana uploads a photo to her folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('driver-photos', '20000000-0000-4000-8000-00000000000b/photo.webp')$$,
  '42501', null, 'Ana cannot upload to the folder of another driver');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('driver-photos', '20000000-0000-4000-8000-00000000000a/other.webp')$$,
  '42501', null, 'anon cannot upload photos');

select * from finish();
rollback;
