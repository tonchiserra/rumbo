-- =====================================================================
-- transporte · Endurecimiento de permisos
-- Supabase otorga por defecto TRUNCATE, REFERENCES, TRIGGER y MAINTAIN a
-- anon, authenticated y service_role en las tablas nuevas de public, aunque
-- auto_expose_new_tables esté en false. TRUNCATE ignora RLS, así que se
-- revocan. También se revoca el uso de secuencias (las columnas identity
-- las completa Postgres; nadie de la API necesita nextval/setval).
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
