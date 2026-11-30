# Rumbo — Carpools (autos particulares)

- **Date:** 2026-11-30
- **Status:** implemented (first iteration), to be iterated on with the user
- **Part of:** the expansion of Rumbo into "the app to get around" from any town, with taxis, buses and shared cars as equal options. Buses are `2026-11-30-bus-schedules-design.md`.

## Goal

Someone who travels by car (to Rosario, to another province, to an event) publishes the trip so others join and share the costs; it also covers trips the taxis do not. It is not a transport service and Rumbo takes no part in the money.

## Decisions (taken without a round of questions, by request: iterate after)

- **Who publishes:** any signed-in account. There is no "passenger" role: the existing accounts (email and password) are enough. A taxi driver can publish a private trip too.
- **Joining:** over WhatsApp with a prefilled message ("¿Me puedo sumar? Somos 2."), like booking a taxi's shared ride. No booking, payment or chat inside the app. The owner adjusts the free seats by hand and can cancel.
- **Contact:** typed in the form with each trip (name and WhatsApp, an Argentine mobile), prefilled from the owner's last trip. Publishing requires accepting that they are shown with the trip. The account behind it (`user_id`) is never public.
- **Costs:** an optional contribution per person, in pesos, up to $ 200.000 (a database CHECK); empty means "A convenir". The form and the list say it is to share fuel and tolls.
- **Where it shows:** in Viajes, mixed by day with the taxis' shared rides, marked "Auto particular". The home page keeps showing only the taxis' rides.
- **Window:** up to 30 days ahead, one date per trip.

## Data model

Migration `20261130221358_carpools.sql`, table `carpools`: `id`, `town_id`, `user_id` (default `auth.uid()`), `origin`, `destination`, `departs_at`, `total_seats` (1 to 8), `available_seats` (0 to total), `contribution` (nullable, 1 to 200.000), `meeting_point`, `notes`, `contact_name`, `contact_phone` (`+549` and 10 digits), `status` (`ride_status`), `created_at`, `updated_at`.

RLS (tested in `14_carpools_test.sql`):

| Who | Can |
|---|---|
| anon, authenticated | Read published, upcoming trips: every column but `user_id` |
| The owner | Read all their trips; publish (as themselves, upcoming, with every seat free); change `available_seats` and `status` only |
| Admin | Everything (moderation: hide or delete abusive trips) |

## Screens

- `/[town]/viajes`: on top, "¿Viajás en tu auto? Publicá el viaje y compartí los gastos." with **Publicar**; then trips by day, taxis' and private ones together. A private trip card: badge, time and route, contribution per person (or "A convenir"), seats, meeting point and notes, "Maneja" with the name, and the seats picker with **Sumarme** (WhatsApp).
- `/[town]/viajes/publicar` (signed in; otherwise `/ingresar?volver=…` and back, also through `/crear-cuenta`): the form and "Tus viajes" (upcoming and last week) with the seats stepper and the cancellation (the same `RideControls` as the taxis' dashboard, with its actions passed in).

## Out of this iteration

Ratings between people, identity checks, reporting a trip, a limit of trips per account, repeating a trip, showing private trips on the home page or in more than one town, searching by destination. Spam is held back for now by email-confirmed accounts and admin moderation.

## Tests

pgTAP `14_carpools_test.sql`; Vitest for the form (`carpool.test.ts`) and the join message (`contact.test.ts`); Playwright `carpools.spec.ts` (publish, see it in Viajes with "Sumarme", cancel; sign-in round trip).
