begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

-- Postgres does not index foreign keys. Without an index whose leading key columns are exactly the
-- foreign key's columns (in any order), deleting a driver or a destination scans the child table
-- (composite keys such as (driver_id, town_id) included). Partial and invalid indexes do not count,
-- and neither do INCLUDE columns. This keeps every current and future foreign key covered.
-- pg_index.indkey is 0-based once cast to int2[].
select is(
  (select coalesce(array_agg(c.conname::text order by c.conname), '{}')
     from pg_constraint c
    where c.contype = 'f'
      and c.connamespace = 'public'::regnamespace
      and not exists (
        select 1
          from pg_index i
         where i.indrelid = c.conrelid
           and i.indisvalid
           and i.indpred is null
           and array_length(c.conkey, 1) <= i.indnkeyatts
           and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] @> c.conkey
           and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] <@ c.conkey
      )),
  '{}'::text[],
  'every foreign key in public has an index that starts with its columns'
);

select * from finish();
rollback;
