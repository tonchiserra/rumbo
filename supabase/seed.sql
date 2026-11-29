-- =====================================================================
-- FAKE data for the cloud DEVELOPMENT project.
-- Never load real names or phone numbers here. Never run it in production.
-- Loaded with `pnpm db:seed`, which can be repeated: it truncates first.
-- =====================================================================

begin;

-- Clears the previous data. CASCADE reaches drivers, duty shifts, fares,
-- shared rides, availabilities and invitations. It does not touch auth.users
-- or profiles.
truncate public.towns, public.services, public.claim_attempts cascade;

insert into public.towns (id, slug, name, province) values
  ('00000000-0000-4000-8000-000000000001', 'totoras', 'Totoras', 'Santa Fe');

insert into public.services (slug, name, icon) values
  ('dentro-del-pueblo', 'Dentro del pueblo', 'home'),
  ('larga-distancia', 'Larga distancia', 'road'),
  ('aeropuerto', 'Aeropuerto', 'plane'),
  ('viajes-compartidos', 'Viajes compartidos', 'group'),
  ('mascotas', 'Acepta mascotas', 'pet'),
  ('equipaje-grande', 'Equipaje grande', 'luggage'),
  ('accesible', 'Accesible', 'accessible');

insert into public.destinations (town_id, name, sort_order) values
  ('00000000-0000-4000-8000-000000000001', 'Dentro del pueblo', 1),
  ('00000000-0000-4000-8000-000000000001', 'Rosario', 2),
  ('00000000-0000-4000-8000-000000000001', 'Aeropuerto de Rosario', 3),
  ('00000000-0000-4000-8000-000000000001', 'Cañada de Gómez', 4);

-- The town's base fares
insert into public.fares (town_id, destination_id, driver_id, price)
select d.town_id, d.id, null, v.price
  from public.destinations d
  join (values
    ('Dentro del pueblo', 3000),
    ('Rosario', 45000),
    ('Aeropuerto de Rosario', 55000),
    ('Cañada de Gómez', 20000)
  ) as v(name, price) on v.name = d.name;

-- Fake drivers (8 visible and 1 hidden without consent)
insert into public.drivers
  (id, town_id, slug, name, phone, bio, vehicle_make, vehicle_model, vehicle_color, vehicle_seats, status, visible, source, consented_at)
values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'ana-perez', 'Ana Pérez', '+5493476000101', 'Viajes en el pueblo y a Rosario.', 'Toyota', 'Etios', 'Gris', 4, 'active', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'bruno-gomez', 'Bruno Gómez', '+5493476000102', 'Remis compartido a Rosario todos los días.', 'Chevrolet', 'Spin', 'Blanco', 6, 'active', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001', 'carla-diaz', 'Carla Díaz', '+5493476000103', null, 'Fiat', 'Cronos', 'Rojo', 4, 'active', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000001', 'diego-ruiz', 'Diego Ruiz', '+5493476000104', 'Aeropuerto y larga distancia.', 'Volkswagen', 'Vento', 'Negro', 4, 'active', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000001', 'elena-sosa', 'Elena Sosa', '+5493476000105', null, 'Renault', 'Logan', 'Azul', 4, 'active', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000001', 'fabian-rossi', 'Fabián Rossi', '+5493476000106', 'Acepto mascotas.', 'Peugeot', '408', 'Gris', 4, 'active', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000107', '00000000-0000-4000-8000-000000000001', 'gabriela-luna', 'Gabriela Luna', '+5493476000107', null, 'Ford', 'Focus', 'Blanco', 4, 'active', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000108', '00000000-0000-4000-8000-000000000001', 'hernan-vega', 'Hernán Vega', '+5493476000108', null, 'Toyota', 'Corolla', 'Plata', 4, 'active', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000001', 'ivan-molina', 'Iván Molina', '+5493476000109', null, 'Fiat', 'Siena', 'Verde', 4, 'active', false, 'admin', null);

-- Services: everyone works within the town; some offer more
insert into public.driver_services (driver_id, service_id)
select d.id, s.id
  from public.drivers d
  join public.services s on s.slug = 'dentro-del-pueblo';

insert into public.driver_services (driver_id, service_id)
select d.id, s.id
  from public.drivers d
  join public.services s on (d.slug, s.slug) in (
    ('ana-perez', 'larga-distancia'),
    ('bruno-gomez', 'viajes-compartidos'),
    ('bruno-gomez', 'larga-distancia'),
    ('diego-ruiz', 'aeropuerto'),
    ('diego-ruiz', 'larga-distancia'),
    ('fabian-rossi', 'mascotas'),
    ('gabriela-luna', 'equipaje-grande')
  );

-- Driver fares (one of them old, to exercise the stale price notice)
insert into public.fares (town_id, destination_id, driver_id, price, updated_at)
select dest.town_id, dest.id, d.id, v.price, now() - make_interval(days => v.days)
  from (values
    ('ana-perez', 'Rosario', 48000, 10),
    ('bruno-gomez', 'Rosario', 42000, 90),
    ('diego-ruiz', 'Aeropuerto de Rosario', 52000, 5)
  ) as v(slug, destination, price, days)
  join public.drivers d on d.slug = v.slug
  join public.destinations dest on dest.name = v.destination and dest.town_id = d.town_id;

-- Duty shifts: rotation over the 9 drivers, from one week ago to two months ahead
-- (always covers the current shift, including day 1 before 06:00)
insert into public.duty_shifts (town_id, date, period, driver_id)
select t.id, shift_day::date, p.period, d.id
  from public.towns t
  cross join generate_series(current_date - 7, current_date + 60, interval '1 day') as shift_day
  cross join (values ('day'::public.shift_period, 0), ('night'::public.shift_period, 4)) as p(period, rotation_offset)
  cross join lateral (
    select id from public.drivers
     where town_id = t.id
     order by slug
    offset ((extract(day from shift_day)::int + p.rotation_offset) % 9)
     limit 1
  ) as d
 where t.slug = 'totoras';

-- Bruno's shared rides: Totoras → Rosario, the next 3 days at 07:00
insert into public.shared_rides
  (town_id, driver_id, origin, destination, departs_at, total_seats, available_seats, price_per_person, meeting_point)
select d.town_id, d.id, 'Totoras', 'Rosario',
       ((current_date + n) + time '07:00') at time zone 'America/Argentina/Buenos_Aires',
       5, 5 - n, 12000, 'Plaza San Martín'
  from public.drivers d
  cross join generate_series(1, 3) as n
 where d.slug = 'bruno-gomez';

-- Available right now
insert into public.availabilities (driver_id, town_id, available_until)
select d.id, d.town_id, now() + v.duration
  from (values ('ana-perez', interval '3 hours'), ('elena-sosa', interval '1 hour')) as v(slug, duration)
  join public.drivers d on d.slug = v.slug;

commit;
