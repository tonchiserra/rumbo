# Rumbo — Ride requests (pedir un remis)

- **Date:** 2026-11-30
- **Status:** implemented (first iteration), to be iterated on with the user
- **Part of:** stage 3 of the MVP spec ("ride requests from the app with real-time acceptance by the driver"), pulled forward. Uber-like: the passenger types where to be picked up and where they go, the drivers of the town get the request, the first one who accepts takes it, and the passenger is told at once so they get in touch.

## Decisions (taken without a round of questions, by request: iterate after)

- **Who requests:** any signed-in account, like carpools. There is no "passenger" role. An account is what lets the passenger follow their request live and keeps spam down (email-confirmed accounts, one open request at a time, at most 6 an hour).
- **What they type:** the pickup address ("¿Dónde te buscamos?") and the destination ("¿A dónde vas?") as free text (an address or a known place, 3 to 120 characters), how many travel (1 to 6), an optional note (200), and their contact: name and WhatsApp (an Argentine mobile). Sending requires accepting that the driver who takes it sees the contact. The next request starts from the last contact and, after an expired or cancelled request, from the same addresses. No maps or geolocation: `Permissions-Policy` keeps `geolocation=()` and there is no geocoding service.
- **When:** now only. An open request waits **20 minutes** (`expires_at`, set by the database). "Expired" is not a stored status: it is an open request past `expires_at`, like "available" for availabilities.
- **Who receives it:** every **active and visible** driver of the town (the ones whose profile the passenger can see), whether or not they marked themselves available. Before accepting they see the addresses, the passengers and the note, never the contact or the account.
- **Accepting:** first come, first served, in one `UPDATE` (`accept_ride_request()`): a second driver gets "Otro conductor lo tomó antes". The driver who accepts gets the passenger's name and WhatsApp, with a prefilled message ("Hola Paula, soy Ana, de Rumbo. Tomé tu pedido de San Martín 450 a Hospital. Voy para allá."). A driver cannot accept their own request.
- **The passenger is told:** their page changes by itself to "¡Ana aceptó tu pedido!" with the driver's photo, car, and WhatsApp and call buttons (message "Hola Ana, te escribo desde Rumbo por mi pedido de … a …"). It also vibrates and, if they allowed notifications and Rumbo is in the background, shows a system notification. The same happens when the request expires ("Nadie tomó tu pedido", with "Pedir de nuevo" and the driver on duty).
- **A popup on every screen while searching (2026-11-30, user request):** once the passenger leaves the request's page, a small popup floats above the bottom bar on every screen ("Buscando conductor… · Tu pedido a Hospital"). It changes by itself to "¡Ana aceptó tu pedido! · Tocá para ver su contacto" or "Nadie tomó tu pedido", vibrates and notifies like the request's page, and opens the request when tapped. After acceptance or expiry it can be closed (×); while searching it stays. It hides on the request's own page, and disappears once the passenger has seen the outcome there.
- **Cancelling:** the passenger cancels while searching or after acceptance ("Ya no lo necesito", reminding them to tell the driver). The driver's card then says "El pasajero canceló". Drivers cannot release a request they accepted (out of this iteration).
- **Drivers are told:** on every dashboard page (the panel layout listens to the town): new requests appear live in Pedidos, a banner points to them from the other pages, the phone vibrates, and with Rumbo in the background a system notification shows. "Mi estado" shows how many are open.

## Realtime without exposing the session

The session cookies are httpOnly (spec 5), so the browser has no session and cannot use Postgres Changes with RLS. Instead:

1. A trigger (`private.broadcast_ride_request_change()`) calls `realtime.send()` on **public Broadcast topics** with only the request id and its status, never addresses or contacts: `ride-requests:<town_id>` (drivers of the town) and `ride-request:<id>` (the passenger waiting for it). `realtime.send()` catches its own errors, so a broadcast never blocks a request.
2. The page listens (`useLiveRefresh` in `src/components/live-refresh.tsx`) and calls `router.refresh()`: the server reads again with the session and RLS. It also refreshes at the next expiry (time passing emits no event) and every 30 s while disconnected.
3. Anyone can subscribe to a public topic, so what leaks is only "a request changed in this town at this time". Town ids are public; request ids are random UUIDs.

**The popup** (`src/components/active-ride-request.tsx`, in the root layout) cannot ask the server on every page: public pages are cached and never read the session. So the request's page keeps `{ id, town, expiresAt }` in localStorage while it searches (`src/lib/browser/active-ride-request.ts`, like the theme), and clears it once the outcome is seen there. Only devices with that record show the popup: it asks for the state through a read-only Server Action (`getRideRequestStatus`, with the session; null if the request is not theirs, which clears the record), listens to `ride-request:<id>` and asks again on each event and at the expiry. While it shows, `<html data-active-ride-request>` makes AppShell leave room for it at the end of the page, and it stays still during page transitions (`view-transition-name: active-ride-request`). A request made on another device does not show here.

`/:town/pedir/*` and `/:town/viajes/publicar` joined the proxy matcher, so the session refreshes on those signed-in pages too (they are refreshed live and stay open for a while).

## Notifications

`src/lib/browser/notifications.ts` + `public/sw.js`. The service worker only shows notifications and focuses or opens the page when one is tapped: no fetch handler, no cache, so it changes nothing else (the MVP spec said "no service worker" because of offline mode, which this is not). It is registered only after the person taps "Avisarme…" and allows notifications. System notifications show only while the page is not visible; a visible page already shows the change.

**Not yet: Web Push.** Notifications come from the open page (or the installed app while the system keeps it alive in the background), not from a server. A driver with Rumbo fully closed does not hear about a request. Web Push needs VAPID keys, a subscriptions table and a server-side sender that can read other users' subscriptions without the Supabase secret key (for example a Supabase Edge Function called from a trigger). Decision pending with the user.

## Data model

Migration `20261130233000_ride_requests.sql`.

- Enum `ride_request_status`: `open`, `accepted`, `cancelled`.
- `ride_requests`: `id`, `town_id`, `user_id` (the passenger's account, default `auth.uid()`), `origin`, `destination`, `passengers` (1 to 6), `notes`, `status`, `expires_at`, `driver_id`, `accepted_at`, `created_at`, `updated_at`. `(driver_id, town_id)` references `drivers (id, town_id)` with `on delete set null (driver_id)`. A CHECK keeps acceptance consistent (open: no driver; accepted: `accepted_at`).
- `ride_request_contacts`: `request_id` (PK, cascade), `name`, `phone` (`+549` and 10 digits), `created_at`. Separate so RLS can show it only to the passenger and the driver who accepted.

| Who | Can |
|---|---|
| anon | Nothing |
| The passenger | Create through `create_ride_request()`; read their requests and contact; cancel (`UPDATE` of `status` to `cancelled` only) |
| An active, visible driver of the town | Read the open, unexpired requests of their town through `open_ride_requests()` (no account, no contact); accept through `accept_ride_request()` |
| The driver who accepted | Read that request and its contact |
| Admin | Read, cancel and delete (moderation) |

Functions (all `SECURITY DEFINER`, `search_path = ''`, `EXECUTE` for `authenticated` only, accepted in `supabase/advisors-allowlist.json`):

- `create_ride_request(p_town_id, p_origin, p_destination, p_passengers, p_notes, p_contact_name, p_contact_phone) → uuid`: an active town, one open request per account (`23505`), at most 6 an hour (`54000`); it locks the account's profile row so two submissions cannot both pass.
- `open_ride_requests() → table`: empty unless the caller is an active, visible driver.
- `accept_ride_request(p_request_id) → text`: `accepted`, `taken`, `cancelled`, `expired`, `not-found` (another town, or their own) or `forbidden` (not an active, visible driver).

## Screens

- **Home** (`/[town]`): "¿A dónde vas?" right under the town, like a ride app. It opens `/[town]/pedir`.
- `/[town]/pedir` (signed in; otherwise `/ingresar?volver=…`): "Pedí un remis", the form and "Cómo funciona". With an open request it goes to that request. The bottom bar marks Remises.
- `/[town]/pedir/[id]` (only the owner; anyone else gets a 404): "Buscando conductor…" (until when it waits, "Avisarme cuando lo acepten", cancel, call the driver on duty), then accepted, expired or cancelled. The route summary is always below.
- `/panel/pedidos` ("Pedidos", second in the dashboard's bottom bar): "Avisarme de pedidos nuevos", "Abiertos" (live, "Aceptar viaje") and "Aceptados por vos" (last 12 hours, with the passenger's contact, or "El pasajero canceló"). A driver whose profile is not published sees why they cannot take requests yet.
- `/panel`: a row "Pedidos de viaje · N abiertos ahora" above the availability.

## Out of this iteration

Web Push (above), scheduled requests ("para más tarde"), maps, geolocation or address autocomplete, fares or price estimates on the request, the driver releasing an accepted request, completing a ride, ratings after the ride, choosing a specific driver, sending only to available drivers, requests in more than one town, and a retention policy for old requests and contacts (today they stay until deleted; to decide).

## Tests

- pgTAP `15_ride_requests_test.sql` (45): RLS and privileges, the open list per kind of driver, the race between two drivers, expiry, own requests, cancelling, the rate limit and the broadcast payload. `07_realtime_test.sql` still holds: Postgres Changes only publishes `availabilities`.
- Vitest: `ride-requests.test.ts` (states, minutes left, outcomes, messages, topics), `ride-request.test.ts` (the form), `active-ride-request.test.ts` (the record kept on the device), navigation, proxy matcher and the E2E fixture arguments.
- Playwright `ride-requests.spec.ts` (serial): the passenger requests, Ana accepts in a second browser, both see each other's WhatsApp live, the passenger cancels and Ana's card says so; the popup follows the search to the home page and Colectivos, turns into "¡Ana aceptó tu pedido!" and opens the request, then is gone; axe on the waiting page, the driver's list and a page with the popup; the sign-in round trip from "¿A dónde vas?".
- `supabase/checks/privileges.sql`: the list of RPC endpoints for `authenticated`, and anon reads no ride requests.
