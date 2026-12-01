-- =====================================================================
-- Rumbo · Real bus data for Totoras (PRODUCTION)
--
-- Source: Instagram @totorasparatodos (public posts):
--   - Empresa General Güemes, schedules (#InfoTerminal, 2026-05-06): Totoras ⇄ Rosario,
--     Totoras ⇄ Centeno and Totoras ⇄ Cañada de Gómez, with the trips that do not run on
--     saturdays and sundays.
--   - Empresa General Güemes, ticket prices from Totoras (2026-11-05). "Boletos solo en efectivo".
--   - Tata Rápido, line Ricardone ⇄ Totoras, Monday to Friday ("Mayo 2026").
-- Not loaded: Tata Rápido's Serodino – Rosario line (its "REF TOTORAS" stop is marked "NO LLEGA
-- A TOTORAS"), and Güemes' Sunday special from Totoras to Centeno at 10:10 (no arrival time).
--
-- Also: Argentina's national holidays with a fixed date (and Carnival and Good Friday 2027) from
-- December 2026 to December 2027, since buses run the sunday schedule on holidays. The movable
-- ones (June 17, August 17, October 12, November 20) are set by decree each year: add them then.
--
-- One DO block, so it is atomic. Running it again leaves the same data: it replaces the trips
-- and fares of these two companies and keeps stops and holidays that already exist.
-- Applied with: pnpm exec supabase db query --remote=<SUPABASE_PROD_REF> -f <this file> --yes
-- =====================================================================

do $$
declare
  v_town uuid := (select id from public.towns where slug = 'totoras');
  v_guemes uuid;
  v_tata uuid;
  v_trip uuid;
  v_route record;
  v_departure text[];
  v_time time;
  v_previous time;
  v_offset smallint;
  v_stop uuid;
begin
  if v_town is null then
    raise exception 'The town totoras does not exist: run supabase/production/bootstrap.sql first';
  end if;

  -- Companies
  insert into public.bus_companies (name, cash_only) values ('Empresa General Güemes', true)
    on conflict (name) do update set cash_only = excluded.cash_only
    returning id into v_guemes;
  insert into public.bus_companies (name) values ('Tata Rápido')
    on conflict (name) do update set name = excluded.name
    returning id into v_tata;

  delete from public.bus_trips where company_id in (v_guemes, v_tata);
  delete from public.bus_fares where company_id in (v_guemes, v_tata);

  -- Stops: (name, locality, in Totoras). Unknown stops in small towns are named after the town.
  insert into public.bus_stops (name, locality, town_id)
  select stop.name, stop.locality, case when stop.locality = 'Totoras' then v_town end
    from (values
      ('Terminal de Totoras', 'Totoras'),
      ('Totoras', 'Totoras'),
      ('Salto Grande', 'Salto Grande'),
      ('Lucio V. López', 'Lucio V. López'),
      ('Luis Palacios', 'Luis Palacios'),
      ('Echeverría', 'Echeverría'),
      ('Ibarlucea', 'Ibarlucea'),
      ('Terminal de Rosario', 'Rosario'),
      ('Larguía', 'Larguía'),
      ('Clason', 'Clason'),
      ('San Genaro', 'San Genaro'),
      ('Centeno', 'Centeno'),
      ('Cañada de Gómez', 'Cañada de Gómez'),
      ('Serodino', 'Serodino'),
      ('Andino', 'Andino'),
      ('Aldao', 'Aldao'),
      ('Puerto General San Martín', 'Puerto General San Martín'),
      ('San Lorenzo', 'San Lorenzo'),
      ('Ricardone', 'Ricardone')
    ) as stop (name, locality)
  on conflict (locality, name) do nothing;

  -- Trips. Each route lists its stops (by name) and its departures: the day types, then one time
  -- per stop ('' = the trip does not stop there). A time earlier than the previous one is after
  -- midnight (day_offset 1).
  for v_route in
    select * from (values
      -- Güemes, Totoras → Rosario. Saturdays and sundays: not the 06:15 and 13:50.
      (v_guemes, 'Totoras – Rosario', null::text,
       array['Terminal de Totoras', 'Salto Grande', 'Lucio V. López', 'Luis Palacios', 'Echeverría', 'Ibarlucea', 'Terminal de Rosario'],
       array[
         array['weekday', '06:15', '06:30', '06:40', '06:55', '07:00', '07:05', '07:30'],
         array['all', '08:05', '08:20', '08:30', '08:40', '08:45', '08:50', '09:15'],
         array['all', '12:03', '12:18', '12:28', '12:33', '12:38', '12:45', '13:05'],
         array['weekday', '13:50', '14:10', '14:20', '14:35', '14:50', '14:55', '15:20'],
         array['all', '15:50', '16:07', '16:15', '16:24', '16:29', '16:34', '17:05'],
         array['all', '17:30', '17:50', '18:00', '18:10', '18:20', '18:25', '18:50'],
         array['all', '20:00', '20:15', '20:25', '20:35', '20:40', '20:45', '21:15'],
         array['all', '23:00', '23:15', '23:22', '23:35', '23:40', '23:45', '00:15']
       ]),
      -- Güemes, Rosario → Totoras. Saturdays: not the 16:45 and 18:30. Sundays: not the 13:10,
      -- 16:45 and 18:30.
      (v_guemes, 'Rosario – Totoras', null,
       array['Terminal de Rosario', 'Ibarlucea', 'Echeverría', 'Luis Palacios', 'Lucio V. López', 'Salto Grande', 'Terminal de Totoras'],
       array[
         array['all', '06:00', '06:25', '06:30', '06:35', '06:45', '06:55', '07:15'],
         array['all', '11:10', '11:40', '11:45', '11:50', '12:00', '12:08', '12:25'],
         array['weekday,saturday', '13:10', '13:35', '13:40', '13:45', '13:55', '14:05', '14:20'],
         array['all', '15:15', '15:45', '15:50', '15:55', '16:05', '16:10', '16:30'],
         array['weekday', '16:45', '17:05', '17:10', '17:15', '17:25', '17:35', '17:55'],
         array['all', '17:50', '18:20', '18:25', '18:30', '18:40', '18:50', '19:05'],
         array['weekday', '18:30', '18:55', '19:00', '19:05', '19:15', '19:25', '19:40'],
         array['all', '21:00', '21:25', '21:30', '21:35', '21:45', '21:55', '22:10']
       ]),
      -- Güemes, Sunday special from Rosario at 09:00. Only the departure is published; it reaches
      -- Totoras around 10:10 (the Sunday special leaves Totoras for Centeno at 10:10).
      (v_guemes, 'Rosario – Totoras',
       'Servicio especial de los domingos. Los horarios de las paradas intermedias no están publicados: llega a Totoras cerca de las 10:10.',
       array['Terminal de Rosario', 'Terminal de Totoras'],
       array[array['sunday', '09:00', '10:10']]),
      -- Güemes, Totoras → Centeno. Saturdays: not the 17:55 and 19:40. Sundays: not the 14:20,
      -- 17:55 and 19:40.
      (v_guemes, 'Totoras – Centeno', null,
       array['Terminal de Totoras', 'Larguía', 'Clason', 'San Genaro', 'Centeno'],
       array[
         array['all', '07:15', '07:24', '07:30', '07:40', '08:00'],
         array['all', '12:25', '12:43', '12:53', '13:05', '13:25'],
         array['weekday,saturday', '14:20', '14:29', '14:35', '14:45', '15:05'],
         array['all', '16:30', '16:49', '16:59', '17:12', '17:32'],
         array['weekday', '17:55', '18:04', '18:10', '18:20', '18:40'],
         array['all', '19:05', '19:17', '19:25', '19:37', '20:09'],
         array['all', '22:10', '22:24', '22:30', '22:40', '23:00']
       ]),
      (v_guemes, 'Totoras – Centeno', 'Termina en San Genaro: no llega a Centeno.',
       array['Terminal de Totoras', 'Larguía', 'Clason', 'San Genaro'],
       array[array['weekday', '19:40', '19:55', '20:00', '20:10']]),
      -- Güemes, Centeno → Totoras. Saturdays and sundays: not the 5:35, 6:40 and 12:59.
      (v_guemes, 'Centeno – Totoras', null,
       array['Centeno', 'San Genaro', 'Clason', 'Larguía', 'Terminal de Totoras'],
       array[
         array['weekday', '06:40', '06:50', '07:00', '07:10', '07:20'],
         array['all', '07:05', '07:15', '07:40', '07:50', '08:05'],
         array['all', '11:04', '11:20', '11:42', '11:52', '12:03'],
         array['weekday', '12:59', '13:10', '13:25', '13:35', '13:50'],
         array['all', '14:59', '15:11', '15:25', '15:40', '15:50'],
         array['all', '16:30', '16:50', '17:12', '17:22', '17:30'],
         array['all', '19:09', '19:21', '19:40', '19:48', '20:00'],
         array['all', '22:09', '22:21', '22:45', '22:55', '23:00']
       ]),
      (v_guemes, 'Centeno – Totoras', 'Sale de San Genaro: no pasa por Centeno.',
       array['San Genaro', 'Clason', 'Larguía', 'Terminal de Totoras'],
       array[array['weekday', '05:35', '05:50', '06:00', '06:15']]),
      -- Güemes, Totoras ⇄ Cañada de Gómez, Monday to Friday only.
      (v_guemes, 'Totoras – Cañada de Gómez', null,
       array['Terminal de Totoras', 'Cañada de Gómez'],
       array[array['weekday', '17:15', '18:05']]),
      (v_guemes, 'Cañada de Gómez – Totoras', null,
       array['Cañada de Gómez', 'Terminal de Totoras'],
       array[array['weekday', '23:10', '00:00']]),
      -- Tata Rápido, Ricardone ⇄ Totoras, Monday to Friday.
      (v_tata, 'Ricardone – Totoras', null,
       array['Ricardone', 'San Lorenzo', 'Puerto General San Martín', 'Aldao', 'Andino', 'Serodino', 'Totoras'],
       array[
         array['weekday', '06:30', '06:45', '06:55', '07:10', '07:25', '07:41', '08:00'],
         array['weekday', '11:00', '11:15', '11:25', '11:40', '11:55', '12:11', '12:36'],
         array['weekday', '16:10', '16:25', '16:35', '16:50', '17:05', '17:21', '17:46'],
         array['weekday', '20:00', '20:15', '20:25', '20:40', '20:55', '21:11', '21:36']
       ]),
      (v_tata, 'Totoras – Ricardone', null,
       array['Totoras', 'Serodino', 'Andino', 'Aldao', 'Puerto General San Martín', 'San Lorenzo', 'Ricardone'],
       array[
         array['weekday', '08:20', '08:40', '08:56', '09:11', '09:26', '09:36', '09:51'],
         array['weekday', '13:00', '13:25', '13:41', '13:56', '14:11', '14:21', '14:36'],
         array['weekday', '17:50', '18:15', '18:31', '18:46', '19:01', '19:11', '19:26'],
         array['weekday', '21:50', '22:15', '22:31', '22:46', '23:01', '23:11', '23:26']
       ])
    ) as route (company, route_name, notes, stops, departures)
  loop
    foreach v_departure slice 1 in array v_route.departures loop
      if cardinality(v_departure) <> cardinality(v_route.stops) + 1 then
        raise exception 'Route % (%): % times for % stops', v_route.route_name, v_departure[2], cardinality(v_departure) - 1, cardinality(v_route.stops);
      end if;

      insert into public.bus_trips (company_id, route_name, service_days, notes)
      values (
        v_route.company,
        v_route.route_name,
        case v_departure[1]
          when 'all' then array['weekday', 'saturday', 'sunday']
          else string_to_array(v_departure[1], ',')
        end::public.bus_service_day[],
        v_route.notes
      )
      returning id into v_trip;

      v_previous := null;
      v_offset := 0;
      for i in 1 .. cardinality(v_route.stops) loop
        v_time := v_departure[i + 1]::time;
        if v_previous is not null and v_time < v_previous then
          v_offset := 1;
        end if;
        select s.id into strict v_stop
          from public.bus_stops s
         where s.name = v_route.stops[i]
           and (s.town_id = v_town or s.locality <> 'Totoras');
        insert into public.bus_trip_stops (trip_id, stop_sequence, stop_id, departs_at, day_offset)
        values (v_trip, i, v_stop, v_time, v_offset);
        v_previous := v_time;
      end loop;
    end loop;
  end loop;

  -- Ticket prices of Güemes from Totoras (list of 2026-11-05).
  insert into public.bus_fares (company_id, town_id, destination_locality, price, updated_on)
  select v_guemes, v_town, fare.destination, fare.price, date '2026-11-05'
    from (values
      ('Rosario', 13800),
      ('Ibarlucea', 10500),
      ('Echeverría', 9400),
      ('La Salada', 8100),
      ('Lucio V. López', 5300),
      ('Salto Grande', 3900),
      ('Larguía', 3000),
      ('Clason', 5500),
      ('San Genaro', 8200),
      ('Centeno', 9600),
      ('Las Bandurrias', 12100),
      ('Casas', 13900),
      ('Cañada Rosquín', 15500),
      ('San Martín de las Escobas', 19800),
      ('San Vicente', 23400),
      ('Angélica', 26500),
      ('Susana', 30800),
      ('Rafaela', 33500)
    ) as fare (destination, price);

  -- National holidays with a fixed date, plus Carnival and Good Friday 2027 (by Easter).
  insert into public.holidays (date, name)
  select holiday.date::date, holiday.name
    from (values
      ('2026-12-08', 'Inmaculada Concepción de María'),
      ('2026-12-25', 'Navidad'),
      ('2027-01-01', 'Año Nuevo'),
      ('2027-02-08', 'Carnaval'),
      ('2027-02-09', 'Carnaval'),
      ('2027-03-24', 'Día Nacional de la Memoria por la Verdad y la Justicia'),
      ('2027-03-26', 'Viernes Santo'),
      ('2027-04-02', 'Día del Veterano y de los Caídos en la Guerra de Malvinas'),
      ('2027-05-01', 'Día del Trabajador'),
      ('2027-05-25', 'Día de la Revolución de Mayo'),
      ('2027-06-20', 'Paso a la Inmortalidad del General Manuel Belgrano'),
      ('2027-07-09', 'Día de la Independencia'),
      ('2027-12-08', 'Inmaculada Concepción de María'),
      ('2027-12-25', 'Navidad')
    ) as holiday (date, name)
  on conflict (date, town_id) do nothing;
end $$;

-- What is loaded now.
select (select count(*) from public.bus_trips t join public.bus_companies c on c.id = t.company_id where c.name = 'Empresa General Güemes')::int as guemes_trips,
       (select count(*) from public.bus_trips t join public.bus_companies c on c.id = t.company_id where c.name = 'Tata Rápido')::int as tata_trips,
       (select count(*) from public.bus_fares f join public.bus_companies c on c.id = f.company_id where c.name = 'Empresa General Güemes')::int as guemes_fares,
       (select count(*) from public.holidays where date >= '2026-12-01')::int as holidays_ahead;
