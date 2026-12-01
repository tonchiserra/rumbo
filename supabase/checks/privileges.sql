-- =====================================================================
-- Rumbo · Read-only privilege checks. One row per check: (name, ok).
-- Run against development (pnpm db:verify) and production (the
-- "Production database" workflow), always with `db query --read-only`.
-- Keep in sync with supabase/tests/06_privileges_test.sql and
-- 08_api_role_grants_test.sql. When a migration adds an RPC endpoint,
-- update the two function lists below in the same change.
-- =====================================================================
select 'the reset_api_role_grants migration is applied' as name,
       exists (
         select 1 from supabase_migrations.schema_migrations where version = '20261129181201'
       ) as ok
union all
select 'every table in public has RLS enabled',
       not exists (
         select 1
           from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
       )
union all
select 'anon cannot write to any table in public',
       not exists (
         select 1
           from information_schema.role_table_grants
          where table_schema = 'public'
            and grantee = 'anon'
            and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
       )
union all
select 'no API role has TRUNCATE, REFERENCES, TRIGGER or MAINTAIN in public',
       not exists (
         select 1
           from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
          cross join (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
          where n.nspname = 'public'
            and c.relkind = 'r'
            and (has_table_privilege(r.role_name, c.oid, 'TRUNCATE')
              or has_table_privilege(r.role_name, c.oid, 'REFERENCES')
              or has_table_privilege(r.role_name, c.oid, 'TRIGGER')
              or has_table_privilege(r.role_name, c.oid, 'MAINTAIN'))
       )
union all
select 'anon cannot read drivers.user_id, source or consented_at',
       not has_column_privilege('anon', 'public.drivers', 'user_id', 'SELECT')
       and not has_column_privilege('anon', 'public.drivers', 'source', 'SELECT')
       and not has_column_privilege('anon', 'public.drivers', 'consented_at', 'SELECT')
union all
select 'anon cannot read profiles, invitations, claim attempts or ride requests',
       not has_table_privilege('anon', 'public.profiles', 'SELECT')
       and not has_table_privilege('anon', 'public.invitations', 'SELECT')
       and not has_table_privilege('anon', 'public.claim_attempts', 'SELECT')
       and not has_table_privilege('anon', 'public.ride_requests', 'SELECT')
       and not has_table_privilege('anon', 'public.ride_request_contacts', 'SELECT')
union all
select 'authenticated cannot update profiles or read claim attempts',
       not has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
       and not has_table_privilege('authenticated', 'public.claim_attempts', 'SELECT')
union all
select 'anon executes only public_duty_shifts, preview_invitation and driver_rating_summaries',
       (select coalesce(array_agg(p.oid::regprocedure::text order by p.oid::regprocedure::text), '{}')
          from pg_proc p
          join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and has_function_privilege('anon', p.oid, 'EXECUTE'))
       = array['driver_rating_summaries(uuid)', 'preview_invitation(text)', 'public_duty_shifts(text,date,date)']
union all
select 'authenticated executes only the eight RPC endpoints',
       (select coalesce(array_agg(p.oid::regprocedure::text order by p.oid::regprocedure::text), '{}')
          from pg_proc p
          join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and has_function_privilege('authenticated', p.oid, 'EXECUTE'))
       = array['accept_ride_request(uuid)', 'claim_invitation(text)', 'create_invitation(uuid)',
               'create_ride_request(uuid,text,text,integer,text,text,text)', 'driver_rating_summaries(uuid)',
               'open_ride_requests()', 'preview_invitation(text)', 'public_duty_shifts(text,date,date)']
union all
select 'new tables and functions in public give anon and authenticated nothing',
       not exists (
         select 1
           from pg_default_acl d
           join pg_namespace n on n.oid = d.defaclnamespace
          cross join lateral aclexplode(d.defaclacl) a
          where n.nspname = 'public'
            and d.defaclrole = 'postgres'::regrole
            and a.grantee in ('anon'::regrole, 'authenticated'::regrole)
       );
