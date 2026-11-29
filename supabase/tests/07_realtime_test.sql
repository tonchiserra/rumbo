begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select is(
  (select relreplident::text from pg_class where oid = 'public.availabilities'::regclass),
  'f',
  'availabilities sends the full row on DELETE (Realtime can filter them by town)'
);

select ok(
  exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'availabilities'
  ),
  'availabilities is published to Realtime'
);

select is(
  (select count(*)::int from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public'),
  1,
  'no other table in public is published to Realtime'
);

select * from finish();
rollback;
