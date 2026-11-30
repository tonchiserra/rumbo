begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

-- Hosted projects grant anon/authenticated full DML and EXECUTE by default.
-- These tests pin the explicit grants that make up the security model.

select is(
  (select count(*)::int
     from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'anon'
      and privilege_type in ('INSERT', 'UPDATE', 'DELETE')),
  0,
  'anon cannot write to any table in public'
);

select ok(
  not has_column_privilege('anon', 'public.drivers', 'user_id', 'SELECT'),
  'anon cannot read drivers.user_id'
);

select ok(
  not has_table_privilege('anon', 'public.profiles', 'SELECT')
    and not has_table_privilege('anon', 'public.invitations', 'SELECT')
    and not has_table_privilege('anon', 'public.claim_attempts', 'SELECT'),
  'anon cannot read profiles, invitations or claim attempts'
);

select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
    and not has_table_privilege('authenticated', 'public.claim_attempts', 'SELECT'),
  'authenticated cannot update profiles or read claim attempts'
);

select ok(
  not has_function_privilege('anon', 'public.claim_invitation(text)', 'EXECUTE')
    and not has_function_privilege('anon', 'public.create_invitation(uuid)', 'EXECUTE'),
  'anon cannot call claim_invitation or create_invitation'
);

select ok(
  has_function_privilege('anon', 'public.public_duty_shifts(text, date, date)', 'EXECUTE')
    and has_function_privilege('anon', 'public.preview_invitation(text)', 'EXECUTE')
    and has_function_privilege('anon', 'public.driver_rating_summaries(uuid)', 'EXECUTE'),
  'anon can call the public RPC endpoints'
);

-- Objects created from now on must not inherit privileges for the API roles.
create table public.default_grants_probe (id int);
create function public.default_grants_probe_fn() returns int language sql as 'select 1';

select ok(
  not has_table_privilege('anon', 'public.default_grants_probe', 'SELECT')
    and not has_table_privilege('authenticated', 'public.default_grants_probe', 'SELECT'),
  'a new table gives no privileges to anon or authenticated'
);

select ok(
  not has_function_privilege('anon', 'public.default_grants_probe_fn()', 'EXECUTE'),
  'a new function is not executable by anon'
);

select ok(
  not has_function_privilege('authenticated', 'public.default_grants_probe_fn()', 'EXECUTE'),
  'a new function is not executable by authenticated'
);

select * from finish();
rollback;
