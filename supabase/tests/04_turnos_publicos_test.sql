begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.conductores (id, localidad_id, slug, nombre, telefono, foto_path, estado, visible, origen, consentimiento_at) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'vera', 'Vera Visible', '+5493476000001', 'v/foto.webp', 'activo', true, 'admin', now()),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'omar', 'Omar Oculto', '+5493476000002', 'o/foto.webp', 'activo', false, 'admin', null),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'sara', 'Sara Suspendida', '+5493476000003', null, 'suspendido', true, 'admin', now());

insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id) values
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'dia', '20000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'noche', '20000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000001', '2026-12-02', 'dia', '20000000-0000-4000-8000-000000000003');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is((select count(*)::int from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02')), 2,
  'los suspendidos no aparecen en las guardias');
select results_eq($$select nombre from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['Vera Visible', 'Omar Oculto'], 'ordenado por fecha y franja');
select results_eq($$select coalesce(slug, '-') from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['vera', '-'], 'el slug solo se expone si el perfil es visible');
select results_eq($$select coalesce(foto_path, '-') from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['v/foto.webp', '-'], 'la foto solo se expone si el perfil es visible');
select results_eq(
  $$select telefono from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02') where franja = 'noche'$$,
  array['+5493476000002'], 'el teléfono del conductor de guardia siempre se muestra');
select throws_ok($$select fecha from public.turnos_publicos('pueblo-prueba', '2026-01-01', '2026-12-31')$$,
  '22023', null, 'el rango máximo es de 62 días');
select throws_ok($$select fecha from public.turnos_publicos('pueblo-prueba', '2026-12-02', '2026-12-01')$$,
  '22023', null, 'hasta no puede ser anterior a desde');
select is((select count(*)::int from public.turnos_publicos('otro-pueblo', '2026-12-01', '2026-12-02')), 0,
  'una localidad inexistente no devuelve turnos');
select results_eq($$select slug from public.conductores order by slug$$, array['vera'],
  'la función no abre la tabla conductores');

select * from finish();
rollback;
