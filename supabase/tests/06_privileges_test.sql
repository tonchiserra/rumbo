begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- By default Supabase grants TRUNCATE, REFERENCES, TRIGGER and MAINTAIN to anon,
-- authenticated and service_role on the tables in public. TRUNCATE bypasses RLS.

select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    cross join (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
    where n.nspname = 'public'
      and c.relkind = 'r'
      and (has_table_privilege(r.role_name, c.oid, 'TRUNCATE')
        or has_table_privilege(r.role_name, c.oid, 'REFERENCES')
        or has_table_privilege(r.role_name, c.oid, 'TRIGGER')
        or has_table_privilege(r.role_name, c.oid, 'MAINTAIN'))),
  0,
  'no API role has TRUNCATE, REFERENCES, TRIGGER or MAINTAIN in public'
);

select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'S'
      and (has_sequence_privilege('anon', c.oid, 'USAGE,SELECT,UPDATE')
        or has_sequence_privilege('authenticated', c.oid, 'USAGE,SELECT,UPDATE'))),
  0,
  'anon and authenticated cannot use the sequences in public'
);

-- Tables created in the future must not inherit those privileges either.
create table public.default_privileges_probe (id int);

select ok(
  not has_table_privilege('anon', 'public.default_privileges_probe', 'TRUNCATE'),
  'a new table does not give TRUNCATE to anon'
);
select ok(
  not has_table_privilege('authenticated', 'public.default_privileges_probe', 'TRUNCATE'),
  'a new table does not give TRUNCATE to authenticated'
);

set local role anon;
select throws_ok($$truncate public.claim_attempts$$, '42501', null, 'anon cannot truncate tables');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
select throws_ok($$truncate public.fares$$, '42501', null, 'a signed-in user cannot truncate tables');

select * from finish();
rollback;
