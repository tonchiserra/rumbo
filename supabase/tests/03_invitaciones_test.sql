begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-000000000001', 'uno@prueba.local'),
  ('30000000-0000-4000-8000-000000000002', 'dos@prueba.local'),
  ('30000000-0000-4000-8000-00000000000f', 'admin@prueba.local');

update public.perfiles set rol = 'admin' where id = '30000000-0000-4000-8000-00000000000f';

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.conductores (id, localidad_id, slug, nombre, telefono, estado, visible, origen) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'xavier', 'Xavier Invitado', '+5493476000001', 'activo', false, 'admin'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'yanina', 'Yanina Invitada', '+5493476000002', 'activo', false, 'admin');

-- Un usuario común no puede crear invitaciones
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.crear_invitacion('20000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'solo un admin crea invitaciones');

-- El admin crea la invitación de Xavier
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);
select lives_ok($$select set_config('prueba.token_x', public.crear_invitacion('20000000-0000-4000-8000-000000000001'), true)$$,
  'el admin crea una invitación');
select is((select count(*)::int from public.invitaciones where conductor_id = '20000000-0000-4000-8000-000000000001'), 1,
  'queda una invitación para Xavier');
select isnt((select token_hash from public.invitaciones where conductor_id = '20000000-0000-4000-8000-000000000001'),
  current_setting('prueba.token_x'), 'se guarda el hash, no el token');
select is(length(current_setting('prueba.token_x')), 43, 'el token es de 32 bytes en base64url sin padding');

-- Vista previa anónima
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select results_eq($$select nombre from public.ver_invitacion(current_setting('prueba.token_x'))$$,
  array['Xavier Invitado'], 'la vista previa muestra el nombre');
select is((select count(*)::int from public.ver_invitacion('token-falso')), 0, 'un token falso no muestra nada');
select throws_ok($$select public.reclamar_invitacion(current_setting('prueba.token_x'))$$,
  '42501', null, 'anon no puede reclamar');

-- El usuario uno reclama el perfil
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is(public.reclamar_invitacion(current_setting('prueba.token_x')), '20000000-0000-4000-8000-000000000001'::uuid,
  'el usuario reclama su perfil');

reset role;
select results_eq(
  $$select user_id::text || '/' || visible::text || '/' || (consentimiento_at is not null)::text
      from public.conductores where id = '20000000-0000-4000-8000-000000000001'$$,
  array['30000000-0000-4000-8000-000000000001/true/true'],
  'el perfil queda asignado, visible y con consentimiento');
select ok((select usado_at is not null from public.invitaciones where conductor_id = '20000000-0000-4000-8000-000000000001'),
  'la invitación queda usada');

-- El usuario dos intenta reusar el link
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is(public.reclamar_invitacion(current_setting('prueba.token_x')), null::uuid, 'un link usado no sirve de nuevo');

reset role;
select is((select count(*)::int from public.intentos_reclamo
            where user_id = '30000000-0000-4000-8000-000000000002' and not exitoso), 1,
  'el intento fallido queda registrado');

-- No se puede invitar a un perfil ya reclamado
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);
select throws_ok($$select public.crear_invitacion('20000000-0000-4000-8000-000000000001')$$,
  'P0002', null, 'no se invita a un perfil ya reclamado');

-- Generar una invitación nueva invalida la anterior
select lives_ok($$select set_config('prueba.token_y1', public.crear_invitacion('20000000-0000-4000-8000-000000000002'), true)$$,
  'primera invitación de Yanina');
select lives_ok($$select set_config('prueba.token_y2', public.crear_invitacion('20000000-0000-4000-8000-000000000002'), true)$$,
  'segunda invitación de Yanina');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.ver_invitacion(current_setting('prueba.token_y1'))), 0,
  'la invitación anterior queda invalidada');
select is((select count(*)::int from public.ver_invitacion(current_setting('prueba.token_y2'))), 1,
  'la invitación nueva es válida');

-- Vencimiento
reset role;
update public.invitaciones set expira_at = now() - interval '1 minute'
 where conductor_id = '20000000-0000-4000-8000-000000000002';
set local role anon;
select is((select count(*)::int from public.ver_invitacion(current_setting('prueba.token_y2'))), 0,
  'una invitación vencida no es válida');

-- Límite de intentos
reset role;
insert into public.intentos_reclamo (user_id, exitoso)
select '30000000-0000-4000-8000-000000000002', false from generate_series(1, 10);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select throws_ok($$select public.reclamar_invitacion('cualquier-token')$$,
  '54000', null, 'demasiados intentos bloquean el reclamo');

select * from finish();
rollback;
