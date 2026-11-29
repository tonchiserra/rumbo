begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select is(
  (select relreplident::text from pg_class where oid = 'public.disponibilidades'::regclass),
  'f',
  'disponibilidades manda la fila completa en los DELETE (Realtime puede filtrarlos por localidad)'
);

select ok(
  exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'disponibilidades'
  ),
  'disponibilidades está publicada en Realtime'
);

select is(
  (select count(*)::int from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public'),
  1,
  'ninguna otra tabla de public se publica en Realtime'
);

select * from finish();
rollback;
