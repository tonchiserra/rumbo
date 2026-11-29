begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Tablas -----------------------------------------------------------------
select has_table('public', 'localidades', 'existe localidades');
select has_table('public', 'perfiles', 'existe perfiles');
select has_table('public', 'conductores', 'existe conductores');
select has_table('public', 'servicios', 'existe servicios');
select has_table('public', 'conductor_servicios', 'existe conductor_servicios');
select has_table('public', 'turnos_guardia', 'existe turnos_guardia');
select has_table('public', 'destinos', 'existe destinos');
select has_table('public', 'tarifas', 'existe tarifas');
select has_table('public', 'viajes_compartidos', 'existe viajes_compartidos');
select has_table('public', 'disponibilidades', 'existe disponibilidades');
select has_table('public', 'invitaciones', 'existe invitaciones');
select has_table('public', 'intentos_reclamo', 'existe intentos_reclamo');

select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'todas las tablas de public tienen RLS habilitado'
);

-- Datos de prueba (se descartan con el rollback) -------------------------
truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-uno', 'Pueblo Uno', 'Santa Fe'),
  ('10000000-0000-4000-8000-000000000002', 'pueblo-dos', 'Pueblo Dos', 'Santa Fe');

insert into public.conductores (id, localidad_id, slug, nombre, telefono, estado, visible, origen, consentimiento_at) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'uno', 'Conductor Uno', '+5493476000001', 'activo', true, 'admin', now()),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'dos', 'Conductor Dos', '+5493476000002', 'activo', true, 'admin', now());

insert into public.destinos (id, localidad_id, nombre) values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario');

insert into public.tarifas (localidad_id, destino_id, conductor_id, precio) values
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 1000);

insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id) values
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'dia', '20000000-0000-4000-8000-000000000001');

-- Restricciones ----------------------------------------------------------
select throws_ok(
  $$insert into public.localidades (slug, nombre, provincia, inicio_turno_dia, inicio_turno_noche)
    values ('mal-orden', 'Mal Orden', 'Santa Fe', '22:00', '06:00')$$,
  '23514', null, 'el turno día debe empezar antes que el turno noche'
);

select throws_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono, origen)
    values ('10000000-0000-4000-8000-000000000001', 'sin-mas', 'Sin Más', '3476656875', 'admin')$$,
  '23514', null, 'el teléfono debe estar en formato E.164'
);

select throws_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono, visible, origen)
    values ('10000000-0000-4000-8000-000000000001', 'sin-consentimiento', 'Sin Consentimiento', '+5493476000009', true, 'admin')$$,
  '23514', null, 'un conductor visible necesita consentimiento'
);

select throws_ok(
  $$insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
    values ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'dia', '20000000-0000-4000-8000-000000000001')$$,
  '23505', null, 'un solo conductor por localidad, fecha y franja'
);

select throws_ok(
  $$insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
    values ('10000000-0000-4000-8000-000000000001', '2026-12-02', 'dia', '20000000-0000-4000-8000-000000000002')$$,
  '23503', null, 'el conductor del turno debe ser de la misma localidad'
);

select throws_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 2000)$$,
  '23505', null, 'una sola tarifa base por destino'
);

select throws_ok(
  $$insert into public.viajes_compartidos
      (localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
            'Totoras', 'Rosario', now() + interval '1 day', 3, 4, 1000)$$,
  '23514', null, 'no puede haber más lugares libres que totales'
);

-- Perfil automático -----------------------------------------------------
insert into auth.users (id, email) values ('30000000-0000-4000-8000-000000000001', 'nuevo@prueba.local');

select results_eq(
  $$select rol::text from public.perfiles where id = '30000000-0000-4000-8000-000000000001'$$,
  array['conductor'],
  'al crear un usuario se crea su perfil con rol conductor'
);

select * from finish();
rollback;
