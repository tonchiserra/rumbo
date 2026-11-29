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

-- E2E test users (contract of plans 3-4, section 6), signed in with a password,
-- which is enabled only in the development project (spec 9.1). The password
-- comes from E2E_PASSWORD through set_config('rumbo.e2e_password', ...) in
-- scripts/seed.mjs: it is never written in the repo. Without it, the users are
-- not created and the rest of the seed loads the same.
--   admin@test.local: admin, no driver.
--   ana@test.local:   owner of ana-perez (linked further down).
--   new@test.local:   no driver (self-registration and invitation E2E).
do $$
declare
  v_password text := nullif(current_setting('rumbo.e2e_password', true), '');
  v_user record;
begin
  if v_password is null then
    raise notice 'E2E_PASSWORD is not set: the E2E test users were not created';
    return;
  end if;

  for v_user in
    select * from (values
      ('00000000-0000-4000-8000-0000000000a1'::uuid, 'admin@test.local'),
      ('00000000-0000-4000-8000-0000000000a2'::uuid, 'ana@test.local'),
      ('00000000-0000-4000-8000-0000000000a3'::uuid, 'new@test.local')
    ) as test_user(id, email)
  loop
    -- The token columns must be '' (not null): Supabase Auth cannot read nulls there.
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_user.id, 'authenticated', 'authenticated', v_user.email,
      extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', ''
    )
    on conflict (id) do update
      set email = excluded.email,
          encrypted_password = excluded.encrypted_password,
          email_confirmed_at = excluded.email_confirmed_at,
          updated_at = now();

    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      v_user.id::text, v_user.id,
      jsonb_build_object('sub', v_user.id::text, 'email', v_user.email, 'email_verified', true),
      'email', now(), now(), now()
    )
    on conflict (provider_id, provider) do nothing;
  end loop;

  -- on_auth_user_created made the profiles (role driver); roles are only changed through SQL.
  update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000000a1';
  update public.profiles set role = 'driver'
   where id in ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a3');
end $$;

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

-- Fake drivers: 8 visible and 2 hidden without consent. Julián Ríos is the
-- admin-created driver that the invitation E2E claims (scripts/e2e-fixtures.mjs).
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
  ('00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000001', 'ivan-molina', 'Iván Molina', '+5493476000109', null, 'Fiat', 'Siena', 'Verde', 4, 'active', false, 'admin', null),
  ('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000001', 'julian-rios', 'Julián Ríos', '+5493476000110', null, 'Renault', 'Kangoo', 'Blanco', 4, 'active', false, 'admin', null);

-- Ana's profile belongs to the E2E user ana@test.local (nothing happens if the user was not created).
update public.drivers d
   set user_id = u.id
  from auth.users u
 where u.email = 'ana@test.local' and d.slug = 'ana-perez';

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

-- Duty shifts: rotation over the first 9 drivers by slug (Julián Ríos, the 10th,
-- has none), from one week ago to two months ahead (always covers the current
-- shift, including day 1 before 06:00)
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
