-- =====================================================================
-- Datos FICTICIOS para el proyecto de DESARROLLO en la nube.
-- Nunca cargar acá nombres ni teléfonos reales. Nunca correrlo en producción.
-- Se carga con `pnpm db:seed`, que se puede repetir: primero vacía los datos.
-- =====================================================================

begin;

-- Vacía los datos anteriores. CASCADE alcanza a conductores, turnos, tarifas,
-- viajes, disponibilidades e invitaciones. No toca auth.users ni perfiles.
truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into public.localidades (id, slug, nombre, provincia) values
  ('00000000-0000-4000-8000-000000000001', 'totoras', 'Totoras', 'Santa Fe');

insert into public.servicios (slug, nombre, icono) values
  ('dentro-del-pueblo', 'Dentro del pueblo', 'casa'),
  ('larga-distancia', 'Larga distancia', 'ruta'),
  ('aeropuerto', 'Aeropuerto', 'avion'),
  ('viajes-compartidos', 'Viajes compartidos', 'grupo'),
  ('mascotas', 'Acepta mascotas', 'mascota'),
  ('equipaje-grande', 'Equipaje grande', 'valija'),
  ('accesible', 'Accesible', 'accesible');

insert into public.destinos (localidad_id, nombre, orden) values
  ('00000000-0000-4000-8000-000000000001', 'Dentro del pueblo', 1),
  ('00000000-0000-4000-8000-000000000001', 'Rosario', 2),
  ('00000000-0000-4000-8000-000000000001', 'Aeropuerto de Rosario', 3),
  ('00000000-0000-4000-8000-000000000001', 'Cañada de Gómez', 4);

-- Tarifas base de la localidad
insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
select d.localidad_id, d.id, null, v.precio
  from public.destinos d
  join (values
    ('Dentro del pueblo', 3000),
    ('Rosario', 45000),
    ('Aeropuerto de Rosario', 55000),
    ('Cañada de Gómez', 20000)
  ) as v(nombre, precio) on v.nombre = d.nombre;

-- Conductores ficticios (8 visibles y 1 oculto sin consentimiento)
insert into public.conductores
  (id, localidad_id, slug, nombre, telefono, bio, vehiculo_marca, vehiculo_modelo, vehiculo_color, vehiculo_lugares, estado, visible, origen, consentimiento_at)
values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'ana-perez', 'Ana Pérez', '+5493476000101', 'Viajes en el pueblo y a Rosario.', 'Toyota', 'Etios', 'Gris', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'bruno-gomez', 'Bruno Gómez', '+5493476000102', 'Remis compartido a Rosario todos los días.', 'Chevrolet', 'Spin', 'Blanco', 6, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001', 'carla-diaz', 'Carla Díaz', '+5493476000103', null, 'Fiat', 'Cronos', 'Rojo', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000001', 'diego-ruiz', 'Diego Ruiz', '+5493476000104', 'Aeropuerto y larga distancia.', 'Volkswagen', 'Vento', 'Negro', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000001', 'elena-sosa', 'Elena Sosa', '+5493476000105', null, 'Renault', 'Logan', 'Azul', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000001', 'fabian-rossi', 'Fabián Rossi', '+5493476000106', 'Acepto mascotas.', 'Peugeot', '408', 'Gris', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000107', '00000000-0000-4000-8000-000000000001', 'gabriela-luna', 'Gabriela Luna', '+5493476000107', null, 'Ford', 'Focus', 'Blanco', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000108', '00000000-0000-4000-8000-000000000001', 'hernan-vega', 'Hernán Vega', '+5493476000108', null, 'Toyota', 'Corolla', 'Plata', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000001', 'ivan-molina', 'Iván Molina', '+5493476000109', null, 'Fiat', 'Siena', 'Verde', 4, 'activo', false, 'admin', null);

-- Servicios: todos trabajan dentro del pueblo; algunos ofrecen más
insert into public.conductor_servicios (conductor_id, servicio_id)
select c.id, s.id
  from public.conductores c
  join public.servicios s on s.slug = 'dentro-del-pueblo';

insert into public.conductor_servicios (conductor_id, servicio_id)
select c.id, s.id
  from public.conductores c
  join public.servicios s on (c.slug, s.slug) in (
    ('ana-perez', 'larga-distancia'),
    ('bruno-gomez', 'viajes-compartidos'),
    ('bruno-gomez', 'larga-distancia'),
    ('diego-ruiz', 'aeropuerto'),
    ('diego-ruiz', 'larga-distancia'),
    ('fabian-rossi', 'mascotas'),
    ('gabriela-luna', 'equipaje-grande')
  );

-- Tarifas propias (una vieja, para probar el aviso de precio desactualizado)
insert into public.tarifas (localidad_id, destino_id, conductor_id, precio, actualizado_at)
select d.localidad_id, d.id, c.id, v.precio, now() - make_interval(days => v.dias)
  from (values
    ('ana-perez', 'Rosario', 48000, 10),
    ('bruno-gomez', 'Rosario', 42000, 90),
    ('diego-ruiz', 'Aeropuerto de Rosario', 52000, 5)
  ) as v(slug, destino, precio, dias)
  join public.conductores c on c.slug = v.slug
  join public.destinos d on d.nombre = v.destino and d.localidad_id = c.localidad_id;

-- Guardias: rotación sobre los 9 conductores, desde una semana atrás hasta dos meses adelante
-- (cubre siempre el turno vigente, también el día 1 antes de las 06:00)
insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
select l.id, dia::date, f.franja, c.id
  from public.localidades l
  cross join generate_series(current_date - 7, current_date + 60, interval '1 day') as dia
  cross join (values ('dia'::public.franja_turno, 0), ('noche'::public.franja_turno, 4)) as f(franja, desplazamiento)
  cross join lateral (
    select id from public.conductores
     where localidad_id = l.id
     order by slug
    offset ((extract(day from dia)::int + f.desplazamiento) % 9)
     limit 1
  ) as c
 where l.slug = 'totoras';

-- Viajes compartidos de Bruno: Totoras → Rosario, los próximos 3 días a las 07:00
insert into public.viajes_compartidos
  (localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona, punto_encuentro)
select c.localidad_id, c.id, 'Totoras', 'Rosario',
       ((current_date + n) + time '07:00') at time zone 'America/Argentina/Buenos_Aires',
       5, 5 - n, 12000, 'Plaza San Martín'
  from public.conductores c
  cross join generate_series(1, 3) as n
 where c.slug = 'bruno-gomez';

-- Disponibles ahora
insert into public.disponibilidades (conductor_id, localidad_id, hasta)
select c.id, c.localidad_id, now() + v.duracion
  from (values ('ana-perez', interval '3 hours'), ('elena-sosa', interval '1 hour')) as v(slug, duracion)
  join public.conductores c on c.slug = v.slug;

commit;
