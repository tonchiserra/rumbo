begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- Supabase otorga por defecto TRUNCATE, REFERENCES, TRIGGER y MAINTAIN a anon,
-- authenticated y service_role en las tablas de public. TRUNCATE ignora RLS.

select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    cross join (values ('anon'), ('authenticated'), ('service_role')) as r(rol)
    where n.nspname = 'public'
      and c.relkind = 'r'
      and (has_table_privilege(r.rol, c.oid, 'TRUNCATE')
        or has_table_privilege(r.rol, c.oid, 'REFERENCES')
        or has_table_privilege(r.rol, c.oid, 'TRIGGER')
        or has_table_privilege(r.rol, c.oid, 'MAINTAIN'))),
  0,
  'ningún rol de la API tiene TRUNCATE, REFERENCES, TRIGGER ni MAINTAIN en public'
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
  'anon y authenticated no pueden usar las secuencias de public'
);

-- Las tablas que se creen en el futuro tampoco deben heredar esos permisos.
create table public.prueba_permisos_por_defecto (id int);

select ok(
  not has_table_privilege('anon', 'public.prueba_permisos_por_defecto', 'TRUNCATE'),
  'una tabla nueva no le da TRUNCATE a anon'
);
select ok(
  not has_table_privilege('authenticated', 'public.prueba_permisos_por_defecto', 'TRUNCATE'),
  'una tabla nueva no le da TRUNCATE a authenticated'
);

set local role anon;
select throws_ok($$truncate public.intentos_reclamo$$, '42501', null, 'anon no puede vaciar tablas');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
select throws_ok($$truncate public.tarifas$$, '42501', null, 'un usuario logueado no puede vaciar tablas');

select * from finish();
rollback;
