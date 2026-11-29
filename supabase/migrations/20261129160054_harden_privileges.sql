-- =====================================================================
-- Rumbo · Privilege hardening
-- By default Supabase grants TRUNCATE, REFERENCES, TRIGGER and MAINTAIN to
-- anon, authenticated and service_role on new tables in public, even when
-- auto_expose_new_tables is false. TRUNCATE bypasses RLS, so they are
-- revoked. Sequence usage is revoked as well (Postgres fills identity
-- columns; nobody on the API needs nextval/setval).
-- =====================================================================

revoke truncate, references, trigger, maintain
  on all tables in schema public
  from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain
  on tables
  from anon, authenticated, service_role;

revoke all on all sequences in schema public from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
