# Rumbo — MVP Design

- **Date:** 2026-11-29
- **Status:** draft for review
- **Name:** Rumbo (decided on 2026-11-29; previously "transporte", provisional).

## Language

- **Code is in English:** identifiers, file and folder names, database objects, comments, tests, commits and documentation, this spec included.
- **Only what the end user sees is in Spanish (rioplatense):** UI copy, WhatsApp messages, user-facing error messages and user-visible URLs (`/totoras/guardias`). This spec quotes that copy in Spanish, with an English gloss where it helps.
- `docs/glossary.md` is the binding naming contract: it maps every domain term between the Spanish UI and the English code, and lists the exact database names.

## 1. Context and goal

In towns like Totoras (Santa Fe) there are no ride-hailing apps. There are remises ("remis", plural "remises", is the local term for a taxi service run with private cars and booked by phone) and private drivers who do long-distance trips, but there is no practical way to know which remis is available, how much it charges or how to contact it. The duty shift schedule (the "guardias": which remis is on call each day and night) is published once a month as an image on a town Instagram account, and new services (for example a "remis compartido", a shared remis from Totoras to Rosario) are barely known.

**MVP goal:** a mobile-first web app where anyone in town can instantly see who is on duty, who is available, the drivers' profiles and prices and the published shared rides, and contact a driver with one tap (call or WhatsApp).

**Success criterion:** a product polished and reliable enough to show to the town authorities, with a foundation ready to grow to neighboring towns.

**Nature of the project:** personal project, no monetization.

## 2. Users

| User | Account | What they do |
|---|---|---|
| Passenger | No (MVP) | Checks duty shifts, available drivers, profiles, fares and shared rides. Contacts drivers by call or WhatsApp. |
| Driver | Yes (email + password) | Maintains their profile, marks themselves available, publishes fares and shared rides. |
| Admin | Yes (email + password) | Adds and approves drivers, builds the monthly duty shift grid, manages destinations and the base fare. |

## 3. Scope

### Included in the MVP
1. Public directory per town: home, duty shifts, drivers, profile, fares and shared rides.
2. "De guardia ahora" (on duty now) and "Disponibles ahora" (available now), with real-time updates.
3. Contact by call (`tel:`) and by WhatsApp (`wa.me`) with a message prefilled for the context.
4. Driver dashboard: profile, photo, services, availability, fares, shared rides and their duty shifts.
5. Admin panel: adding drivers, invitations, signup approval, suspension, monthly duty shift grid, destinations and base fare.
6. Driver onboarding in two ways: created by the admin and claimed through an invitation, or self-registered and approved by the admin.
7. Installable app (PWA manifest, no offline mode).

### Out of the MVP (future stages, each with its own spec)
- **Stage 2:** passenger accounts and passenger ratings/reviews of drivers. Reviews are for drivers only.
- **Stage 3:** ride requests from the app with real-time acceptance by the driver. **Pulled forward (2026-11-30), first iteration implemented:** spec `2026-11-30-ride-requests-design.md`.
- Payments, social sign-in (Google may come later, section 9.1), push notifications (Web Push; ride requests only notify from the open page), offline mode, per-town admins, managing towns from the UI.

## 4. Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js (App Router), strict TypeScript | Community and React ecosystem. Server Components minimize client-side JS. |
| Backend / data | Supabase in region `sa-east-1` (São Paulo): Postgres + RLS, Auth, Storage, Realtime | Everything in a single service. Database-level security. Realtime ready for stage 3. |
| Hosting | Vercel Hobby, functions in `gru1` (São Paulo) | Next's native platform. Free for personal, non-commercial use. |
| Validation | Zod | Validates all data entering the server. |
| Styles | Tailwind CSS v4 + design tokens in CSS variables | Visual and motion tokens are defined in the `/design` stage. |
| Animation | React `<ViewTransition>`, CSS (including scroll-driven animations) and Motion (`LazyMotion`) only for gestures and physics | Lightest option first. |
| Tests | Vitest, pgTAP (own runner, `scripts/pgtap.mjs`), Playwright + axe, Lighthouse CI | |
| CI/CD | GitHub (private repo) + GitHub Actions + Vercel Git integration | |

Supabase lives in a **new account** dedicated to the project, because the current account already uses its 2 free projects. That account hosts the **development** and **production** projects. **User decision (2026-11-29): no local Supabase and no Docker; work always happens against the cloud.**

## 5. Architecture

- **Public reads:** Server Components that read with a Supabase client **without cookies** (publishable key, `anon` role, subject to RLS), so that public pages are cacheable. The session client (`@supabase/ssr`) is only used in `/panel`, `/admin` and the Server Actions. Data is cached with tags per town and entity (`drivers:{townId}`, `driver:{driverId}`, `duty-shifts:{townId}`, `fares:{townId}`, `shared-rides:{townId}`). Each mutation invalidates only the affected tags.
- **Current shift:** computed on the server on every request, with the town's local time (section 8.1), over the cached duty shifts (tag `duty-shifts:{townId}`). It is a dynamic hole inside the cached page, so it changes exactly at the shift change time. A cache that expired at the shift change would not be enough: `cacheLife` revalidates in the background, and the first visit after the change would see the previous shift.
- **Writes:** Server Actions with the user's session, validated with Zod and subject to RLS, also for the admin. They return a typed result (`{ ok: true, data } | { ok: false, error: { code, message } }`).
- **Supabase secret key:** never used at any point while the app runs. Operations that need extra privileges go through narrow SQL functions (section 9.3).
- **Realtime:** the client subscribes to changes in the `availabilities` table for its town (Realtime Postgres Changes, which respects RLS) for "Disponibles ahora". It is a table separate from `drivers` so that events only carry `driver_id`, `town_id` and `available_until`, and so that turning availability on or off does not invalidate the profile cache. The client also uses a local timer to remove from the list anyone who reaches `available_until`, since expiry by time does not produce a database event.
- **Session:** `@supabase/ssr` with httpOnly, Secure and SameSite cookies. `proxy.ts` only refreshes the session. Authorization is checked again on every protected page and in every Server Action, on top of RLS.

## 6. Screen map

Public URLs include the town. While there is only one, `/` redirects to `/totoras`. Visible path segments are UI, so they stay in Spanish; the `[town]` parameter is internal. The bottom bar of a town has five sections: Inicio, one per way to get around (Remises, with Conductores, Guardias and Tarifas as tabs; Colectivos; Viajes) and Ajustes.

| Route | Access | Content |
|---|---|---|
| `/[town]` | Public | Like the home of a ride app: the town on top (a button to switch it); "¿A dónde vas?" (request a ride); on duty now (featured, with call and WhatsApp, the one quick action); shortcuts (drivers, duty shifts, fares, publish a trip); handy now (the next bus to the main destination, the base fares); available now; upcoming shared rides; other ways to get around (photo cards); an invitation for drivers |
| `/[town]/ajustes` | Public | Last section of the bottom bar. Settings saved on the device (localStorage, no cookies): theme (light, dark or like the device), town, the way in for drivers, share the app |
| `/[town]/guardias` | Public | Calendar of the month with day and night periods, with the current shift highlighted |
| `/[town]/conductores` | Public | Directory with a filter by services |
| `/[town]/conductores/[slug]` | Public | Profile: photo, vehicle, services, fares, upcoming duty shifts, call and WhatsApp |
| `/[town]/viajes` | Public | Upcoming shared rides of the taxis and private car trips (carpools), with booking or joining through WhatsApp |
| `/[town]/viajes/publicar` | Signed in (any account) | Publish a private car trip to share costs, and manage your own (spec `2026-11-30-carpools-design.md`) |
| `/[town]/pedir` | Signed in (any account) | Request a taxi now: pickup address, destination, passengers and contact (spec `2026-11-30-ride-requests-design.md`) |
| `/[town]/pedir/[id]` | The passenger who sent it | The request, live: searching, accepted (the driver and how to contact them), expired or cancelled |
| `/[town]/colectivos` | Public | Bus schedules by destination: next departures, the way back and the full timetable by day type (spec `2026-11-30-bus-schedules-design.md`) |
| `/[town]/tarifas` | Public | Base fare per destination |
| `/ingresar` | Public | Sign-in with email and password |
| `/crear-cuenta` | Public | Create an account (email, password, repeat password); then confirm the email |
| `/recuperar` | Public | Ask for a password reset link (always the same answer) |
| `/nueva-contrasena` | Signed in (the recovery link signs in) | Choose a new password |
| `/registro` | Signed in, without a driver profile | Driver signup (stays pending) |
| `/reclamar/[token]` | Public, then signed in | Take over a profile created by the admin |
| `/panel` | Driver | My status: "Estoy disponible" (I'm available) button |
| `/panel/pedidos` | Driver | Open ride requests of the town, live, to accept; the accepted ones with the passenger's contact |
| `/panel/perfil` | Driver | Details, photo, vehicle, services |
| `/panel/tarifas` | Driver | Prices per destination |
| `/panel/viajes` | Driver | Publish, duplicate, edit seats and cancel shared rides |
| `/panel/guardias` | Driver | My upcoming duty shifts |
| `/admin/conductores` | Admin | Adding drivers, invitations, approval of pending drivers, suspension, visibility |
| `/admin/guardias` | Admin | Monthly duty shift grid and "copiar mes anterior" (copy previous month) |
| `/admin/tarifas` | Admin | Destinations and the town's base fare |

After login, the app redirects by case: admin → `/admin/conductores`; driver with a profile → `/panel`; user without a driver profile → `/registro`. The admin never uses the driver pages: opening `/panel/...` or `/registro` also sends them to `/admin/conductores`. The email links come back to the internal route handler `/auth/confirmar` (section 9.1).

## 7. Data model

All tables live in the `public` schema, with RLS enabled and `created_at` / `updated_at`.

### `towns`
`id`, `slug` (unique), `name`, `province`, `time_zone` (default `America/Argentina/Buenos_Aires`), `day_shift_start` (time, default 06:00), `night_shift_start` (time, default 22:00), `active`.
Constraint: `day_shift_start < night_shift_start`.

### `profiles`
`id` (= `auth.users.id`), `role` (`driver` | `admin`, default `driver`).
A trigger creates the row when the user signs up. **The role is only changed through SQL**: there is no UPDATE policy for users. The first admin is assigned in the initial script.

### `drivers`
`id`, `town_id`, `user_id` (nullable, unique; null until the driver profile is claimed), `slug` (unique per town), `name`, `photo_path`, `phone` (E.164), `whatsapp` (E.164, nullable; if null, `phone` is used), `bio`, `vehicle_make`, `vehicle_model`, `vehicle_color`, `vehicle_seats`, `status` (`pending` | `active` | `suspended`), `visible` (bool), `source` (`admin` | `signup`), `consented_at`.
- The driver **cannot** change `status`, `visible`, `town_id`, `user_id`, `source`, `slug` or `consented_at`. A `BEFORE INSERT OR UPDATE` trigger protects them, because the admin and the drivers share the `authenticated` role and column privileges cannot tell them apart. On an INSERT by a non-admin, the trigger forces `status = 'pending'`, `visible = false`, `source = 'signup'`, `user_id = auth.uid()` and `consented_at = now()`.
- The `anon` role has SELECT only on the public columns. `user_id`, `source` and `consented_at` are excluded, so anonymous reads must list columns (never `select *`).
- Constraint: `visible` implies `consented_at IS NOT NULL`.

### `availabilities`
`driver_id` (PK), `town_id`, `available_until` (timestamptz), `updated_at`.
- "Available now" ⇔ the row exists, `available_until > now()`, and the driver is `active` and `visible`.
- "Ya no estoy disponible" (I'm no longer available) deletes the row.
- It is the table published in Realtime.

### `services` and `driver_services`
Catalog (`id`, `slug`, `name`, `icon`) and join table (`driver_id`, `service_id`).
Initial seed, editable through SQL (seed content stays in Spanish): "dentro del pueblo" (in town), "larga distancia" (long distance), "aeropuerto" (airport), "viajes compartidos" (shared rides), "mascotas" (pets), "equipaje grande" (large luggage), "accesible" (accessible).

### `duty_shifts`
`id`, `town_id`, `date` (date), `period` (`day` | `night`), `driver_id`.
Unique: (`town_id`, `date`, `period`). The `night` shift of date D runs from D's `night_shift_start` to D+1's `day_shift_start`.

### `destinations`
`id`, `town_id`, `name`, `sort_order`. Editable examples: "dentro del pueblo" (in town), Rosario, "aeropuerto de Rosario" (Rosario airport), Cañada de Gómez.

### `fares`
`id`, `town_id`, `destination_id`, `driver_id` (nullable; null = the town's base fare), `price` (integer, pesos), `note`, `updated_at`.
Unique: `UNIQUE NULLS NOT DISTINCT (destination_id, driver_id)`, which also prevents two base fares for the same destination.

**Town consistency:** `duty_shifts`, `fares`, `shared_rides` and `availabilities` reference `drivers (id, town_id)`, and `fares` also references `destinations (id, town_id)`, with composite foreign keys. That way a duty shift or a fare never mixes towns.

### `shared_rides`
`id`, `town_id`, `driver_id`, `origin`, `destination`, `departs_at` (timestamptz), `total_seats`, `available_seats`, `price_per_person`, `meeting_point`, `notes`, `status` (`published` | `cancelled`).
Constraints: `0 <= available_seats <= total_seats`. "Full" ("Completo" in the UI) is not a status: it is derived from `available_seats = 0`.

### `invitations`
`id`, `driver_id`, `token_hash` (SHA-256), `expires_at` (creation + 7 days), `used_at`, `created_by`.
Generating a new invitation invalidates that driver's previous ones.

### `claim_attempts`
`user_id`, `created_at`, `succeeded`. Used to limit claim attempts (section 9.3).

### `driver_ratings`
`id`, `driver_id`, `score` (1 to 5), `created_at`. Read side only, ahead of stage 2: the directory shows each driver's stars (average with one decimal and count) through `driver_rating_summaries(p_town_id)`, a SECURITY INVOKER function; RLS lets anyone read the ratings of active, visible drivers, and only `driver_id` and `score` are granted. Nobody can write a rating through the API yet: passenger accounts and the rating flow come with stage 2 and its own spec. Until then only the development seed loads ratings (fake), so production shows no stars.

### Storage
Bucket `driver-photos` with public read. Path: `{driver_id}/{uuid}.webp`. Inserting, reading metadata, updating and deleting require being the driver's owner or an admin. Upsert needs all three policies: INSERT, SELECT and UPDATE.

## 8. Business rules

### 8.1 On duty now
With `t` = current time in the town's `time_zone` and `today` = local date:
- `day_shift_start <= t < night_shift_start` → shift (`today`, `day`)
- `t >= night_shift_start` → shift (`today`, `night`)
- `t < day_shift_start` → shift (`today − 1`, `night`)

It is a pure TypeScript function, with edge-case tests: 05:59, 06:00, 21:59, 22:00, 23:59, 00:00, and month and year rollovers. If the shift is not loaded, the page shows "No hay guardia cargada para este turno" (no duty shift loaded for this shift) and highlights the available drivers. A driver's "next duty shift" is their first shift whose end is later than the current time.

### 8.2 Availability
The driver chooses 1 h, 2 h, 4 h or "hasta el próximo cambio de turno" (until the next shift change). The app stores `availabilities.available_until` (upsert), with a maximum of 12 h. "Ya no estoy disponible" deletes the row. No cleanup process is needed: availability is computed by comparing with the current time.

### 8.3 Fares
For each destination, the driver's profile shows their own fare or, if they have none, the base fare labeled "tarifa de referencia" (reference fare). Every fare shows "actualizado hace X días" (updated X days ago). If more than 60 days have passed, it is flagged "puede estar desactualizada" (may be out of date).

### 8.4 Shared rides
- They are published by choosing one or more dates, and one row is created per date. There is a "duplicar" (duplicate) button.
- They are visible while `status = 'published' AND departs_at > now()`.
- The driver adjusts `available_seats` by hand.
- Booking is through WhatsApp with a prefilled message that includes destination, date, time and number of seats.

### 8.5 Visibility and consent
- A driver created by the admin starts `active` with `visible = false`.
- They become visible when they claim their invitation and accept publishing their details (`consented_at`), or when the admin records that they gave their consent.
- A self-registered driver gives their consent when signing up and starts `pending`.
- **The duty shift calendar shows the on-duty driver's name and phone number even if their profile is not visible**, because that information is already published officially. What is not shown is the full profile.
  - To allow this, the read-only function `public_duty_shifts(p_town_slug text, p_from date, p_to date)` is used: `SECURITY DEFINER`, fixed `search_path`, `EXECUTE` granted to `anon` and `authenticated`, with a maximum range of 62 days. It returns `date`, `period`, `driver_id`, `name`, `phone`, `whatsapp`, and `slug` and `photo_path` only if the driver is visible. It excludes `suspended` drivers.
  - It is an intentional, narrow public endpoint. RLS on `drivers` does not change.
  - A `security_invoker` view is not used, because it would apply the anonymous user's RLS and hide the non-visible drivers.
- **Initial data:** fake data is used during development. Real data is loaded only with each driver's consent or the admin's validation.

### 8.6 Contact
- Phone numbers are validated and normalized to E.164 (`libphonenumber-js`, region AR). An Argentine number written without "15" or "9" does not reveal whether it is a mobile, so the form asks "¿Es celular?" (is it a mobile?), defaulting to yes. The WhatsApp number is always stored as a mobile (`+549…`).
- Links: `tel:+549…` and `https://wa.me/549…?text=…`.
- Default messages (UI copy, in Spanish):
  - Profile or duty shift: "Hola {nombre}, te escribo desde {app}. Necesito un remis."
  - Shared ride: "Hola {nombre}, quiero reservar {n} lugar(es) para el viaje a {destino} del {fecha} a las {hora}."

## 9. Authentication and authorization

### 9.1 Login
**User decision (2026-11-29): native Supabase email + password; Google may come later.** It replaces the Google OAuth sign-in this spec first planned. The user also chose email + password over email codes.

- **Pages:** `/ingresar` (email and password), `/crear-cuenta` (email, password and repeat password; the account must confirm its email before signing in), `/recuperar` (sends a password reset link) and `/nueva-contrasena` (new password, with the session the recovery link opened). Sign-in redirects by case (section 6) and honors a safe `?volver=`. Sign-out (`signOut()`, local scope) closes this device only.
- **Email links:** they come back to the internal route handler `/auth/confirmar`. With `token_hash` + `type` it calls `verifyOtp`, which works on any device (our Spanish templates in `supabase/templates/`). With `code` it calls `exchangeCodeForSession`, which only works in the browser that asked (Supabase's default templates). Then it redirects to a safe `next`, or to `/ingresar?error=enlace` with a Spanish explanation.
- **Passwords:** at least 10 characters, with letters and digits. Auth enforces it (`minimum_password_length`, `password_requirements = letters_digits`) and the forms validate the same rules with Zod. Leaked-password protection needs Supabase Pro (accepted advisor, `supabase/advisors-allowlist.json`).
- **No account enumeration:** a wrong password and an unknown email both get "Email o contraseña incorrectos"; "Confirmá tu email antes de ingresar" only shows after the right password. Sign-up and password recovery always answer the same, whether the email has an account or not.
- **Configuration as code:** the Auth settings of the development project live in `supabase/config.jsonc` and are pushed with `supabase config push` after reviewing `supabase config diff` (the file only declares what we manage). Email confirmations on, anonymous sign-ins off, Site URL `http://localhost:3000` and the redirect allow list `http://localhost:3000/**`, `http://localhost:3100/**`.
- **Email delivery (SMTP):** Supabase's default SMTP is for development only: it only delivers to the members of the Supabase organization, about 2 emails per hour, on a best-effort basis, and on the free plan it does not allow custom templates, so the development project sends the default English emails. **Production needs a custom SMTP** (for example Resend) before real drivers can sign up; it also unlocks the Spanish templates. Decision pending (plan 5). No captcha for now.
- **E2E:** tests sign in as the seeded test users and never create accounts (every real sign-up sends an email).

### 9.2 Permission matrix (RLS)

| Resource | Anonymous | Driver | Admin |
|---|---|---|---|
| towns, services, destinations | read | read | all |
| drivers | read active and visible; duty shift data through `public_duty_shifts()` | read the public ones and their own; edit their own (allowed columns) | all |
| driver_services | read those of visible drivers | manage their own | all |
| duty_shifts | read | read | all |
| fares | read base fares and those of visible drivers | manage their own | all |
| shared_rides | read future published rides of visible drivers | manage their own | all |
| availabilities | read those of visible drivers | manage their own | all |
| invitations, claim_attempts | none | none (only through functions) | create and read invitations |
| profiles | none | read their own | read all |
| ride_requests, ride_request_contacts | none | the passenger: create (function), read and cancel their own; an active, visible driver: the open ones of the town through `open_ride_requests()`, accept (function), then that request and its contact | read, cancel, delete |

Implementation rules:
- Policies use `TO anon` / `TO authenticated` together with ownership predicates (`(select auth.uid())`).
- UPDATE policies have both `USING` and `WITH CHECK`.
- The admin check is a function `private.is_admin()` that reads `profiles`, in the non-exposed `private` schema, with a fixed `search_path`. The same goes for `private.my_driver_id()` and `private.my_editable_driver_id()` (the latter returns null if the driver is suspended).
- A `suspended` driver cannot write anything.
- `user_metadata` is never used for authorization.
- **Explicit privileges:** new tables are not exposed to the Data API automatically. Each migration declares its `GRANT`s.
- **Functions:** the first migration revokes `EXECUTE` from `PUBLIC` by default on new functions. `SECURITY DEFINER` functions in `public` are intentional RPC endpoints, with `search_path = ''` and an explicit `GRANT EXECUTE` per role.
- The Supabase advisors run on every schema change.

### 9.3 Claiming an invitation
Three SQL functions:
- **`create_invitation(p_driver_id)`:** `SECURITY INVOKER`, admin only. Deletes that driver's unused invitations, generates a token of 32 random bytes (base64url, no padding), stores only its SHA-256 and returns the token exactly once.
- **`preview_invitation(p_token)`:** `SECURITY DEFINER`, for `anon` and `authenticated`. Returns the driver's name, photo and town if the invitation is valid. It is used for the "¿Sos {nombre}?" (is this you, {name}?) preview.
- **`claim_invitation(p_token)`:** `SECURITY DEFINER`, `authenticated` only. In a single transaction:
  1. If the user has 10 or more failed attempts in the last hour, it rejects with an error.
  2. It looks up the invitation by `sha256(p_token)`, which must be neither expired nor used, and whose driver has no `user_id` and is not suspended, provided the user does not already have a driver.
  3. If it is valid, it sets `user_id = auth.uid()`, sets `consented_at`, `visible = true` and `used_at`, and returns the driver id.
  4. If it is not, it **returns null instead of raising an error**, so that the failed attempt stays recorded (an error would roll back the record).

The token only travels in the link.

### 9.4 Flows
- **A. Invitation:** the admin creates the driver and generates the invitation, which is shared through WhatsApp with a prefilled message. The driver opens `/reclamar/[token]`, sees a preview ("¿Sos {nombre}?"), signs in (or creates an account and confirms the email), accepts publishing their details and lands on `/panel`. A brand-new account comes back to the invitation after confirming the email: the return path (`?volver=`) goes through `/crear-cuenta` into the confirmation link (plan 3, task 10).
- **B. Self-registration:** the driver creates an account at `/crear-cuenta`, confirms the email (the link lands on `/registro`), fills in `/registro` and stays `pending`, with "Tu perfil está en revisión" (your profile is under review). The admin sees a counter of pending drivers and approves (`active`, `visible`) or rejects.
- **C. Suspension:** the admin sets `suspended`. The driver disappears from the public site and RLS blocks their writes.

## 10. Frontend and animation

### 10.1 Principles
- Mobile first.
- Server Components by default. Client components only for interactive parts: availability, the real-time list, forms and the duty shift grid.
- Native elements first: `<dialog>`, the Popover API and HTML forms. No heavy UI kit. Complex pieces, such as a draggable bottom sheet, are chosen in the `/design` stage.
- Forms with `useActionState` and `useOptimistic`.
- Fonts with `next/font` and images with `next/image`.

### 10.2 Animation layers

| Layer | Tool | Use |
|---|---|---|
| Navigation | React `<ViewTransition>` + transition types | Directional forward/back slide. Shared element: the driver's photo, from the card to the profile. |
| Enter, exit and reorder | `<ViewTransition>` | Additions and removals in "Disponibles ahora", lists, toasts |
| Gestures and physics | Motion with `LazyMotion` + `m` | Dragging sheets, swipe, bounce of the availability button |
| Scroll | CSS `animation-timeline: view()` | Sections appearing on scroll |
| Microinteractions | CSS | Pressed state, skeletons, indicators |

### 10.3 Rules
- Each component defines its enter, exit and state-change animations, using motion tokens (durations and easing curves) defined in `/design`.
- Only `transform` and `opacity` are animated. Durations from 150 to 300 ms. No animation blocks interaction.
- `prefers-reduced-motion` is respected: animations are reduced to fades or turned off.
- Without View Transitions support, the app works the same, just without transitions.
- Before implementing, check the documentation of the installed Next/React version for the status of `<ViewTransition>` (stable or experimental) and the configuration it requires.
- Animations are audited with the `review-animations` and `improve-animations` skills.

### 10.4 Installable
`manifest.webmanifest` with icons, `display: standalone` and theme colors (defined in `/design`). No offline service worker in the MVP. Ride requests add a notification-only one (`public/sw.js`: no fetch handler, no cache), registered only when someone turns notifications on.

## 11. Error handling
- Server Actions return typed results with messages in Spanish. Raw database errors are never shown.
- Animated toasts. Optimistic UI rolls back on its own if the action fails.
- `error.tsx` and `not-found.tsx` per segment, plus `global-error.tsx`, with retry and back-to-home actions.
- If the real-time connection drops, the "reconectando" (reconnecting) indicator appears and the list refreshes every 30 s until it reconnects.
- Designed empty states: no duty shift loaded, no available drivers, no shared rides, no fares.
- Observability: Vercel logs, Speed Insights and Web Analytics (within the free limits).

## 12. Security
- **Headers:** CSP, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy` and `frame-ancestors 'none'`.
- **CSP (verified with Next 16.4.6):** a nonce-based CSP forces dynamic rendering and is incompatible with PPR/`cacheComponents`. The SRI variant does not cover the inline scripts that Next generates. The cache-compatible option is a static CSP with `script-src 'self' 'unsafe-inline'`, plus `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` and `connect-src` limited to Supabase. **User decision (2026-11-29): static, cache-compatible CSP.**
- **Data:** Zod on every server input. RLS on every table, with tests (section 13).
- **Files:** photos are validated by type (images only) and size (max. 2 MB). The client downscales them to about 512 px in WebP before uploading.
- **Secret key:** the Supabase secret key is never used at runtime. The publishable key is the only one exposed to the browser.
- **Dependencies:** pinned versions, committed lockfile, automatic alerts (Dependabot) and prompt patch updates for Next, React and Supabase.
- **Personal data:** for drivers, only what they consented to is published. Passengers' data is stored only for ride requests: the contact they typed (name and WhatsApp), shown only to the driver who accepts, with their consent (spec `2026-11-30-ride-requests-design.md`; retention policy pending).
- **Firewall:** the Vercel firewall keeps its default configuration.

## 13. Tests

| Type | Tool | Minimum coverage |
|---|---|---|
| Unit | Vitest | Current shift (8.1), availability expiry, fare age, phone normalization, building WhatsApp messages and links, slug generation |
| Database | pgTAP (`pnpm db:test`) | An anonymous user does not see pending, suspended or hidden drivers. A driver cannot edit another driver or change protected columns. Invitations are single-use, expire and have an attempt limit. Storage only in one's own folder. |
| E2E | Playwright (phone viewport) + axe | Home → profile → correct WhatsApp link. Driver availability visible in the public view. Publishing a shared ride. Admin duty shift grid. Invitation flow. |
| Performance | Lighthouse CI (mobile, simulated 4G) | LCP ≤ 2.5 s (target 2 s), INP ≤ 200 ms, CLS ≤ 0.05. First-load JS ≤ 150 KB gzip on public routes. Adjusted once after measuring the base project, then fixed in CI. |

Database and E2E tests run against the **cloud development project**, never against production. pgTAP tests empty tables inside a transaction that is rolled back at the end. `supabase test db` needs a Docker container and psql is not installed, so pgTAP runs through our own runner without Docker (`scripts/pgtap.mjs`, `pnpm db:test`), which refuses any target other than the development project.

## 14. Environments and deployment
- **Environments:** development (Supabase project 1, in the cloud: local Next development, tests and Vercel previews, with fake data) and production (Supabase project 2). There is no local Supabase.
- **Repo:** private on GitHub. Vercel creates a preview per PR and deploys production from `main`.
- **GitHub Actions:** typecheck, lint, Vitest, pgTAP, Playwright and Lighthouse CI.
- **Migrations:** they live in `supabase/migrations`. They are applied to development from CI when pushing to a branch with a PR, and to production when merging to `main`.
- **Keep-alive:** a daily Vercel Schedules task runs a minimal query against each Supabase project to avoid the pause after 7 days of inactivity.
- **Domain:** `*.vercel.app` until a custom domain is chosen.
- **Required tools:** Vercel CLI (not installed yet) and Supabase CLI (devDependency). No Docker.

## 15. Risks and assumptions
- **Additional Supabase account:** created to get around the limit of 2 free projects. It is a gray area of the terms of service. Risk-free alternative: the organization belongs to someone else and the user joins it with the Developer role.
- **Vercel Hobby:** only allows personal, non-commercial use. If the project is handed over to the municipality or becomes a business, it has to move to Pro or migrate.
- **`<ViewTransition>`:** it may still be experimental in the installed version (checked before implementing).
- **CSP vs cache:** see section 12.
- **Email delivery:** sign-up and password recovery depend on email. The default SMTP only reaches the organization's members, so production needs a custom SMTP (section 9.1), and each driver needs an email address they can open on their phone.
- **Email link scanners:** some mail security scanners open links before the user does, which uses up a single-use link. If it happens, `/auth/confirmar` becomes a page with a confirm button (POST) instead of verifying on GET.
- **Auth rate limits by IP:** sign-in, sign-up and recovery run in Server Actions, so Supabase sees the server's IP, shared by every user (by default 30 sign-ins and sign-ups per 5 minutes per IP). Enough for one town; revisit if more towns join.
- **Real data:** only with consent. The names and phone numbers from the Instagram calendar are not loaded until there is that consent or the admin's validation.

## 16. Project skills
Installed in `.claude/skills/` (registered in `skills-lock.json`):
- `supabase`
- `supabase-postgres-best-practices`
- `vercel-react-view-transitions`
- `review-animations`
- `improve-animations`
- `find-animation-opportunities`
- `animation-vocabulary`
- `playwright-cli`

The global skills `frontend-design`, `impeccable`, `vercel-react-best-practices`, `react-doctor`, `modern-web-guidance`, `accessibility`, `web-perf`, `core-web-vitals`, `security-review` and `security-best-practices` are used too.
