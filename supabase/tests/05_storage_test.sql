begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into auth.users (id, email) values ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local');

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.conductores (id, localidad_id, user_id, slug, nombre, telefono, estado, visible, origen, consentimiento_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana', '+5493476000001', 'activo', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', null, 'beto', 'Beto', '+5493476000002', 'activo', false, 'admin', null);

select results_eq(
  $$select public::text || '/' || file_size_limit::text from storage.buckets where id = 'fotos-conductores'$$,
  array['true/2097152'], 'el bucket de fotos es público y limita a 2 MB');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('fotos-conductores', '20000000-0000-4000-8000-00000000000a/foto.webp')$$,
  'Ana sube una foto a su carpeta');
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('fotos-conductores', '20000000-0000-4000-8000-00000000000b/foto.webp')$$,
  '42501', null, 'Ana no puede subir a la carpeta de otro conductor');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('fotos-conductores', '20000000-0000-4000-8000-00000000000a/otra.webp')$$,
  '42501', null, 'anon no puede subir fotos');

select * from finish();
rollback;
