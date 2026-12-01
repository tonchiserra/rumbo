# Rumbo — Bus schedules (colectivos)

- **Date:** 2026-11-30
- **Status:** implemented (first iteration), to be iterated on with the user
- **Part of:** the expansion of Rumbo into "the app to get around" from any town: taxis (remises), buses and shared cars, as equal options. This spec covers buses. Shared cars between private people are a separate spec.

## Goal

Answer "when does the next bus to Rosario leave, and when is the last one back?" for every town in Rumbo, and grow to new towns without schema changes.

## Decisions

- **Who loads the data:** anyone with permission, eventually. For now only the admin, directly in the database with SQL. No admin screens.
- **How people look it up:** by destination, with the next departures first (option A), then the full timetable by day type.
- **Data model:** a simplified GTFS (option A), not a flat departures table, so one trip serves every stop it passes, the way back is just another trip, and a destination does not need to be a Rumbo town.

## Data model

Migration `20261130220118_bus_schedules.sql`. All tables have RLS with a public read policy and `GRANT SELECT` to `anon` and `authenticated`; there are no write grants or policies (the admin loads with SQL as the table owner).

| Table | Columns | Notes |
|---|---|---|
| `bus_companies` | `id`, `name` (unique), `phone`, `website`, `created_at` | |
| `bus_stops` | `id`, `name`, `locality`, `town_id` (nullable), `created_at` | Unique `(locality, name)`. `locality` is what people pick as a destination ("Rosario"); `town_id` is set when the locality is a Rumbo town. |
| `bus_trips` | `id`, `company_id`, `route_name`, `service_days` (`bus_service_day[]`, not empty), `valid_from`, `valid_until`, `notes`, `created_at` | One departure. `bus_service_day` = `weekday` · `saturday` · `sunday`. The optional season (`valid_from`/`valid_until`) covers summer schedules. |
| `bus_trip_stops` | `trip_id`, `stop_sequence`, `stop_id`, `departs_at` (local `time`), `day_offset` (0 or 1) | Primary key `(trip_id, stop_sequence)`. The time of the last stop is the arrival. `day_offset = 1` after midnight. A stop used by a trip cannot be deleted. |
| `holidays` | `id`, `date`, `name`, `town_id` (null = national) | Unique `(date, town_id)` with `NULLS NOT DISTINCT`. Buses run the **sunday** schedule on holidays. |
| `bus_fares` | `id`, `company_id`, `town_id`, `destination_locality`, `price`, `updated_on`, `created_at` | Ticket price in pesos from a Rumbo town to a locality, per company (migration `20261201000000_bus_fares.sql`, 2026-11-30). Unique `(company_id, town_id, destination_locality)`. `updated_on` is the date of the published price list. A locality can have a price without schedules. `bus_companies.cash_only` says "Boletos solo en efectivo". |

The development seed loads two made-up companies over real localities (Totoras, Cañada de Gómez, San Lorenzo, Rosario), both directions, all day types, and the fixed-date national holidays of 2026 and 2027. In production the admin loads the real schedules and, every year, the official holidays (including the movable ones).

## Rules (src/lib/domain/bus-schedules.ts)

- **Day type of a date:** saturday, sunday or weekday; a holiday (national or the town's) counts as sunday.
- **A trip runs on a date** when its day types include that date's type and the date is inside its season.
- **Destinations of a town:** the localities a trip reaches after one of the town's stops, most served first, without the town's own locality.
- **A connection** from A to B: get on at the first stop of the trip in A, get off at the last stop in B after it. The way back uses the destination's stops as origin and the town's locality as destination.
- **Next departures:** today's departures from now on (town time zone), within the next 24 hours, including yesterday's trips that leave after midnight. If none is left, tomorrow's first ones, labelled "Mañana".
- **Times** are minutes from the service day's midnight (over 1440 after midnight), shown as `HH:MM`.

## Screen

`/[town]/colectivos` (public). The `<h1>` "Colectivos" is visually hidden, like the other sections.

1. Destination chips (`?destino=<slug of the locality>`); the busiest one by default.
2. Direction tabs: "Ida a {destino}" / "Vuelta a {pueblo}" (`?sentido=vuelta`), with the sliding underline.
3. "Próximas salidas": the next one in a large card (time, company and route, where it leaves from, arrival time and stop, duration) and up to three more as rows.
4. "Boleto {pueblo} – {destino}": what the ticket costs, one row per company with a price for that destination (and "Solo en efectivo"). Nothing when no company publishes one.
5. "Horario completo": a segmented control Hábiles / Sábados / Domingos (with "Los feriados tienen el horario de los domingos"), opening on today's type, where the departures already gone are muted.
6. "Precios del boleto": every price from the town, per company and from the cheapest, with how old the list is ("Actualizado hace 25 días"; after 60 days, "puede estar desactualizado") and whether it is cash only.

Data is read with `getBusTrips(townId)` (trips with a stop in the town, `cacheLife('hours')`), `getBusFares(townId)` (`cacheLife('hours')`) and `getHolidays(townId)` (`cacheLife('days')`). SQL changes do not revalidate the cache: they show within the hour.

## Navigation

With buses, the bottom bar would have six items. It now has four, one per way to get around: **Inicio · Remises · Colectivos · Viajes**. "Remises" opens on the drivers directory and groups Conductores, Guardias and Tarifas, which show tabs on top (a route group layout, `src/app/[town]/(taxis)/`); their URLs do not change. The driver profile stays outside the group, without tabs.

## Out of this iteration

Maps and routes on a map, a form to load schedules, editors with their own permission, real-time positions, the next bus on the home page.

## Tests

- pgTAP `13_bus_schedules_test.sql`: RLS on every table, the checks (day types, season, day offset, unique holiday, protected stops), public read, no writes for `anon` or `authenticated`.
- Vitest `bus-schedules.test.ts` (day types, seasons, destinations, connections both ways, next departures across midnight and into tomorrow, text helpers) and `toBusTrip` in `mappers.test.ts`.
- Playwright: the bus page (next departure, way back, day type switch) and axe on `/totoras/colectivos`; the navigation steps go through "Remises".

## Production data (2026-11-30)

The real schedules and prices of Totoras come from the public posts of Instagram @totorasparatodos and live in `supabase/production/data/2026-11-30-colectivos.sql` (applied at the owner's request): Empresa General Güemes (Totoras ⇄ Rosario, ⇄ Centeno, ⇄ Cañada de Gómez, and its price list of 2026-11-05) and Tata Rápido (Ricardone ⇄ Totoras). Left out on purpose: Tata Rápido's Serodino – Rosario line (marked "No llega a Totoras") and Güemes' Sunday special from Totoras to Centeno at 10:10 (no arrival time published). The fixed-date national holidays up to December 2027 are loaded too; the movable ones are added each year when the decree sets them.
