begin;
create extension if not exists pgtap with schema extensions;
select plan(53);

-- =====================================================================
-- Datos de prueba
--   Ana:   activa y visible (usuario ...0a)
--   Beto:  activo pero oculto, sin consentimiento (usuario ...0b)
--   Carla: pendiente, sin cuenta
--   Darío: suspendido (usuario ...0d)
--   Usuario ...0e: sin conductor (se registra en el test)
--   Usuario ...0f: admin
-- =====================================================================
truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local'),
  ('30000000-0000-4000-8000-00000000000b', 'beto@prueba.local'),
  ('30000000-0000-4000-8000-00000000000d', 'dario@prueba.local'),
  ('30000000-0000-4000-8000-00000000000e', 'nuevo@prueba.local'),
  ('30000000-0000-4000-8000-00000000000f', 'admin@prueba.local');

update public.perfiles set rol = 'admin' where id = '30000000-0000-4000-8000-00000000000f';

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.conductores (id, localidad_id, user_id, slug, nombre, telefono, estado, visible, origen, consentimiento_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana Visible', '+5493476000001', 'activo', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000b', 'beto', 'Beto Oculto', '+5493476000002', 'activo', false, 'admin', null),
  ('20000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000001', null, 'carla', 'Carla Pendiente', '+5493476000003', 'pendiente', false, 'registro', now()),
  ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000d', 'dario', 'Dario Suspendido', '+5493476000004', 'suspendido', true, 'admin', now());

insert into public.servicios (id, slug, nombre) values
  ('40000000-0000-4000-8000-000000000001', 'aeropuerto', 'Aeropuerto'),
  ('40000000-0000-4000-8000-000000000002', 'mascotas', 'Mascotas');

insert into public.conductor_servicios (conductor_id, servicio_id) values
  ('20000000-0000-4000-8000-00000000000a', '40000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-00000000000b', '40000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-00000000000d', '40000000-0000-4000-8000-000000000001');

insert into public.destinos (id, localidad_id, nombre) values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Aeropuerto');

insert into public.tarifas (localidad_id, destino_id, conductor_id, precio) values
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 20000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 22000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 21000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000d', 19000);

insert into public.viajes_compartidos (id, localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona, estado) values
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'publicado'),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() - interval '1 day', 4, 3, 12000, 'publicado'),
  ('60000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '2 days', 4, 3, 12000, 'cancelado'),
  ('60000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'publicado'),
  ('60000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000d', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'publicado');

insert into public.disponibilidades (conductor_id, localidad_id, hasta) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours'),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours'),
  ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours');

insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id) values
  ('10000000-0000-4000-8000-000000000001', current_date, 'dia', '20000000-0000-4000-8000-00000000000b');

-- =====================================================================
-- Anónimo (16)
-- =====================================================================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select results_eq($$select slug from public.conductores order by slug$$, array['ana'],
  'anon solo ve conductores activos y visibles');
select throws_ok($$select user_id from public.conductores$$, '42501', null,
  'anon no puede leer user_id');
select results_eq($$select conductor_id from public.conductor_servicios$$,
  array['20000000-0000-4000-8000-00000000000a']::uuid[],
  'anon solo ve servicios de conductores visibles');
select results_eq($$select coalesce(conductor_id::text, 'base') from public.tarifas order by 1$$,
  array['20000000-0000-4000-8000-00000000000a', 'base'],
  'anon ve la tarifa base y las de conductores visibles');
select results_eq($$select id from public.viajes_compartidos$$,
  array['60000000-0000-4000-8000-000000000001']::uuid[],
  'anon solo ve viajes publicados, futuros y de conductores visibles');
select results_eq($$select conductor_id from public.disponibilidades$$,
  array['20000000-0000-4000-8000-00000000000a']::uuid[],
  'anon solo ve disponibilidades de conductores visibles');
select is((select count(*)::int from public.turnos_guardia), 1, 'anon puede leer turnos');
select is((select count(*)::int from public.localidades), 1, 'anon puede leer localidades');
select is((select count(*)::int from public.destinos), 2, 'anon puede leer destinos');
select is((select count(*)::int from public.servicios), 2, 'anon puede leer servicios');
select throws_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono)
    values ('10000000-0000-4000-8000-000000000001', 'equis', 'Equis', '+5493476000099')$$,
  '42501', null, 'anon no puede crear conductores');
select throws_ok($$update public.destinos set nombre = 'Hackeado'$$, '42501', null,
  'anon no puede editar destinos');
select throws_ok($$select id from public.perfiles$$, '42501', null, 'anon no puede leer perfiles');
select throws_ok($$select id from public.invitaciones$$, '42501', null, 'anon no puede leer invitaciones');
select throws_ok($$select id from public.intentos_reclamo$$, '42501', null, 'anon no puede leer intentos');
select throws_ok(
  $$insert into public.disponibilidades (conductor_id, localidad_id, hasta)
    values ('20000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000001', now())$$,
  '42501', null, 'anon no puede crear disponibilidades');

-- =====================================================================
-- Ana, conductora activa (18)
-- =====================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select results_eq($$select slug from public.conductores order by slug$$, array['ana'],
  'Ana ve los conductores públicos (incluida ella)');
select lives_ok($$update public.conductores set bio = 'Hola, soy Ana' where id = '20000000-0000-4000-8000-00000000000a'$$,
  'Ana edita su bio');
select results_eq($$select bio from public.conductores where id = '20000000-0000-4000-8000-00000000000a'$$,
  array['Hola, soy Ana'], 'la bio quedó guardada');

-- RLS filtra la fila: 0 filas afectadas, sin error. Se verifica al final.
update public.conductores set bio = 'pirata' where id = '20000000-0000-4000-8000-00000000000b';

select throws_ok($$update public.conductores set estado = 'pendiente' where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana no puede cambiar su estado');
select throws_ok($$update public.conductores set visible = false where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana no puede cambiar su visibilidad');
select throws_ok($$update public.conductores set slug = 'ana-2' where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana no puede cambiar su slug');
select lives_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000a', 30000)$$,
  'Ana crea una tarifa propia');
select throws_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000b', 30000)$$,
  '42501', null, 'Ana no puede crear tarifas de Beto');
select throws_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', null, 30000)$$,
  '42501', null, 'Ana no puede crear tarifas base');
select lives_ok(
  $$insert into public.viajes_compartidos (localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '3 days', 4, 4, 12000)$$,
  'Ana publica un viaje');
select throws_ok(
  $$insert into public.viajes_compartidos (localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 'Totoras', 'Rosario', now() + interval '3 days', 4, 4, 12000)$$,
  '42501', null, 'Ana no puede publicar viajes de Beto');
select lives_ok(
  $$insert into public.disponibilidades (conductor_id, localidad_id, hasta)
    values ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '1 hour')
    on conflict (conductor_id) do update set hasta = excluded.hasta$$,
  'Ana actualiza su disponibilidad');
select lives_ok($$delete from public.disponibilidades where conductor_id = '20000000-0000-4000-8000-00000000000a'$$,
  'Ana deja de estar disponible');
select throws_ok(
  $$insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
    values ('10000000-0000-4000-8000-000000000001', current_date, 'noche', '20000000-0000-4000-8000-00000000000a')$$,
  '42501', null, 'Ana no puede cargar guardias');
select is((select count(*)::int from public.perfiles), 1, 'Ana solo ve su propio perfil');
select throws_ok($$update public.perfiles set rol = 'admin' where id = '30000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana no puede volverse admin');
select lives_ok(
  $$insert into public.conductor_servicios (conductor_id, servicio_id)
    values ('20000000-0000-4000-8000-00000000000a', '40000000-0000-4000-8000-000000000002')$$,
  'Ana agrega un servicio propio');
select throws_ok(
  $$insert into public.conductor_servicios (conductor_id, servicio_id)
    values ('20000000-0000-4000-8000-00000000000b', '40000000-0000-4000-8000-000000000002')$$,
  '42501', null, 'Ana no puede agregar servicios a Beto');

-- =====================================================================
-- Darío, suspendido (3)
-- =====================================================================
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000d","role":"authenticated"}', true);

select results_eq($$select slug from public.conductores order by slug$$, array['ana', 'dario'],
  'un suspendido ve su propio perfil');

-- RLS filtra la fila: 0 filas afectadas. Se verifica al final.
update public.conductores set bio = 'intento' where id = '20000000-0000-4000-8000-00000000000d';

select throws_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000d', 30000)$$,
  '42501', null, 'un suspendido no puede crear tarifas');
select throws_ok(
  $$insert into public.disponibilidades (conductor_id, localidad_id, hasta)
    values ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', now() + interval '1 hour')$$,
  '42501', null, 'un suspendido no puede marcarse disponible');

-- =====================================================================
-- Usuario nuevo que se registra como conductor (3)
-- =====================================================================
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000e","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono, estado, visible, origen)
    values ('10000000-0000-4000-8000-000000000001', 'nuevo', 'Nuevo Conductor', '+5493476000005', 'activo', true, 'admin')$$,
  'un usuario nuevo puede registrarse');
select results_eq(
  $$select estado::text || '/' || visible::text || '/' || origen::text || '/' ||
           (user_id = '30000000-0000-4000-8000-00000000000e')::text
      from public.conductores where slug = 'nuevo'$$,
  array['pendiente/false/registro/true'],
  'el registro queda pendiente, oculto y a su nombre aunque intente otra cosa');
select throws_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono)
    values ('10000000-0000-4000-8000-000000000001', 'nuevo-2', 'Otro Más', '+5493476000006')$$,
  '23505', null, 'un usuario no puede tener dos perfiles de conductor');

-- =====================================================================
-- Verificaciones como postgres (2)
-- =====================================================================
reset role;

select is((select bio from public.conductores where id = '20000000-0000-4000-8000-00000000000b'), null::text,
  'Ana no pudo editar a Beto');
select is((select bio from public.conductores where id = '20000000-0000-4000-8000-00000000000d'), null::text,
  'un suspendido no puede editar su perfil');

-- =====================================================================
-- Admin (11)
-- =====================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);

select results_eq($$select slug from public.conductores order by slug$$,
  array['ana', 'beto', 'carla', 'dario', 'nuevo'], 'el admin ve todos los conductores');
select lives_ok($$update public.conductores set estado = 'activo', visible = true where id = '20000000-0000-4000-8000-00000000000c'$$,
  'el admin aprueba a un pendiente');
select lives_ok($$update public.conductores set slug = 'ana-v' where id = '20000000-0000-4000-8000-00000000000a'$$,
  'el admin puede cambiar campos administrados');
select lives_ok(
  $$insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
    values ('10000000-0000-4000-8000-000000000001', current_date, 'noche', '20000000-0000-4000-8000-00000000000a')$$,
  'el admin carga guardias');
select lives_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', null, 25000)$$,
  'el admin carga la tarifa base');
select lives_ok(
  $$insert into public.destinos (localidad_id, nombre) values ('10000000-0000-4000-8000-000000000001', 'Cañada de Gómez')$$,
  'el admin crea destinos');
select is((select count(*)::int from public.perfiles), 5, 'el admin ve todos los perfiles');
select lives_ok($$select id from public.invitaciones$$, 'el admin puede leer invitaciones');
select throws_ok($$update public.perfiles set rol = 'conductor' where id = '30000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'los roles solo se cambian por SQL, ni siquiera el admin');
select lives_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono, estado, visible, origen)
    values ('10000000-0000-4000-8000-000000000001', 'cargado', 'Cargado Por Admin', '+5493476000007', 'activo', false, 'admin')$$,
  'el admin carga un conductor sin cuenta');
select results_eq(
  $$select coalesce(user_id::text, 'sin-cuenta') || '/' || origen::text from public.conductores where slug = 'cargado'$$,
  array['sin-cuenta/admin'], 'el trigger no pisa los datos que carga el admin');

select * from finish();
rollback;
