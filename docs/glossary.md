# Glossary and language rules

## Language rules

- **Everything in English:** code identifiers, file and folder names, database objects (tables, columns, enums, functions, policies, constraints, triggers, buckets), comments, test names, scripts, environment variables, CI, commit messages and documentation.
- **Spanish (rioplatense) only for what the end user sees:** UI copy, page titles and metadata, WhatsApp messages, error messages shown in the UI, and user-visible URLs.
- **User-visible URLs stay in Spanish** because they are part of the UI: `/totoras/guardias`, `/totoras/conductores/ana-perez`, `/totoras/viajes`, `/totoras/tarifas`, `?servicio=…`, `?mes=…`. Route *parameters* are internal and go in English (`[town]`, `[slug]`).
- **Seed data stays in Spanish** (names, places, service names), because it is content shown in the UI. Data slugs (`dentro-del-pueblo`) are content too.
- SQL exception messages are internal and go in English. The app maps error codes to Spanish UI messages.
- Git history is not rewritten. From now on, commits use English Conventional Commits.

## Domain terms

| Spanish (UI) | English (code) |
|---|---|
| localidad, pueblo | town |
| conductor, remisero | driver |
| pasajero | passenger |
| guardia, turno de guardia | duty shift |
| franja (día / noche) | period (`day` / `night`) |
| turno actual | current shift |
| cambio de turno | shift change |
| disponible, disponibilidad | available, availability |
| "disponible hasta" | `available_until` |
| tarifa | fare |
| tarifa base / de referencia | base fare / reference fare |
| destino | destination |
| viaje compartido | shared ride |
| lugares (libres / totales) | seats (available / total) |
| punto de encuentro | meeting point |
| sale a las | departs at |
| servicio | service |
| vehículo (marca, modelo, color, lugares) | vehicle (make, model, color, seats) |
| invitación, reclamar | invitation, claim |
| intento de reclamo | claim attempt |
| consentimiento | consent |
| perfil (de usuario) | profile |
| rol | role |
| estado (pendiente, activo, suspendido) | status (`pending`, `active`, `suspended`) |
| origen del alta (admin, registro) | source (`admin`, `signup`) |
| estado del viaje (publicado, cancelado) | ride status (`published`, `cancelled`) |
| panel del conductor | driver dashboard |
| zona horaria | time zone |

## Database (exact names)

Migrations have never been applied to a live database (the local stack was removed and the cloud project does not exist yet), so they are **rewritten in place** with these names instead of adding rename migrations.

### Enums

| Before | After |
|---|---|
| `rol_usuario` (`conductor`, `admin`) | `user_role` (`driver`, `admin`) |
| `estado_conductor` (`pendiente`, `activo`, `suspendido`) | `driver_status` (`pending`, `active`, `suspended`) |
| `origen_conductor` (`admin`, `registro`) | `driver_source` (`admin`, `signup`) |
| `franja_turno` (`dia`, `noche`) | `shift_period` (`day`, `night`) |
| `estado_viaje` (`publicado`, `cancelado`) | `ride_status` (`published`, `cancelled`) |

### Tables and columns

Columns not listed keep their name (`id`, `slug`, `bio`, `whatsapp`, `visible`, `user_id`, `token_hash`, `created_at`, `updated_at`).

| Before | After |
|---|---|
| `localidades` | `towns` |
| ├ `nombre`, `provincia`, `zona_horaria` | `name`, `province`, `time_zone` |
| ├ `inicio_turno_dia`, `inicio_turno_noche` | `day_shift_start`, `night_shift_start` |
| └ `activa` | `active` |
| `perfiles` | `profiles` |
| └ `rol` | `role` |
| `conductores` | `drivers` |
| ├ `localidad_id`, `nombre`, `foto_path`, `telefono` | `town_id`, `name`, `photo_path`, `phone` |
| ├ `vehiculo_marca`, `vehiculo_modelo`, `vehiculo_color`, `vehiculo_lugares` | `vehicle_make`, `vehicle_model`, `vehicle_color`, `vehicle_seats` |
| └ `estado`, `origen`, `consentimiento_at` | `status`, `source`, `consented_at` |
| `servicios` | `services` |
| └ `nombre`, `icono` | `name`, `icon` |
| `conductor_servicios` | `driver_services` |
| └ `conductor_id`, `servicio_id` | `driver_id`, `service_id` |
| `turnos_guardia` | `duty_shifts` |
| └ `localidad_id`, `fecha`, `franja`, `conductor_id` | `town_id`, `date`, `period`, `driver_id` |
| `destinos` | `destinations` |
| └ `localidad_id`, `nombre`, `orden` | `town_id`, `name`, `sort_order` |
| `tarifas` | `fares` |
| ├ `localidad_id`, `destino_id`, `conductor_id` | `town_id`, `destination_id`, `driver_id` |
| └ `precio`, `nota`, `actualizado_at` | `price`, `note`, `updated_at` (standard trigger) |
| `viajes_compartidos` | `shared_rides` |
| ├ `localidad_id`, `conductor_id`, `origen`, `destino` | `town_id`, `driver_id`, `origin`, `destination` |
| ├ `sale_at`, `lugares_total`, `lugares_libres` | `departs_at`, `total_seats`, `available_seats` |
| └ `precio_por_persona`, `punto_encuentro`, `notas`, `estado` | `price_per_person`, `meeting_point`, `notes`, `status` |
| `disponibilidades` | `availabilities` |
| └ `conductor_id`, `localidad_id`, `hasta` | `driver_id`, `town_id`, `available_until` |
| `invitaciones` | `invitations` |
| └ `conductor_id`, `expira_at`, `usado_at`, `creado_por` | `driver_id`, `expires_at`, `used_at`, `created_by` |
| `intentos_reclamo` | `claim_attempts` |
| └ `exitoso`, `creado_at` | `succeeded`, `created_at` |

Constraints, indexes, triggers and policies are renamed after their table and column, in English (for example `drivers_slug_format`, `drivers_visible_requires_consent`, `duty_shifts_unique`, `"drivers: public read of active visible"`). The auth trigger is `on_auth_user_created`.

### Functions

| Before | After |
|---|---|
| `private.tocar_updated_at()` | `private.touch_updated_at()` |
| `private.tocar_actualizado_at()` | removed (`fares` uses `updated_at`) |
| `private.crear_perfil()` | `private.create_profile()` |
| `private.es_admin()` | `private.is_admin()` |
| `private.mi_conductor()` | `private.my_driver_id()` |
| `private.mi_conductor_editable()` | `private.my_editable_driver_id()` |
| `private.proteger_conductor()` | `private.protect_driver_columns()` |
| `public.turnos_publicos(p_localidad_slug, p_desde, p_hasta)` returns `fecha, franja, conductor_id, nombre, telefono, whatsapp, slug, foto_path` | `public.public_duty_shifts(p_town_slug, p_from, p_to)` returns `date, period, driver_id, name, phone, whatsapp, slug, photo_path` |
| `public.crear_invitacion(p_conductor_id)` | `public.create_invitation(p_driver_id)` |
| `public.ver_invitacion(p_token)` returns `conductor_id, nombre, foto_path, localidad` | `public.preview_invitation(p_token)` returns `driver_id, name, photo_path, town` |
| `public.reclamar_invitacion(p_token)` | `public.claim_invitation(p_token)` |

### Storage

| Before | After |
|---|---|
| bucket `fotos-conductores` | bucket `driver-photos` |

## Code layout

| Before | After |
|---|---|
| `src/lib/dominio/` | `src/lib/domain/` |
| `src/lib/datos/` | `src/lib/data/` |
| `src/componentes/` | `src/components/` |
| `src/lib/tiempo.ts` | `src/lib/time.ts` |
| `src/app/[localidad]/` | `src/app/[town]/` (visible segments like `guardias/` stay in Spanish) |
| `src/lib/config/seguridad.ts`, `icono.tsx` | `security.ts`, `icon.tsx` |
| `src/app/icono-192.png`, `icono-512.png` | `src/app/icon-192.png`, `icon-512.png` |
| `scripts/pgtap.mjs`, `sembrar.mjs`, `supabase-desarrollo.mjs`, `generar-env-local.mjs`, `e2e-disponibilidad.mjs` | `scripts/pgtap.mjs`, `seed.mjs`, `supabase-dev.mjs`, `generate-env-local.mjs`, `e2e-availability.mjs` |
| `scripts/lib/destino-desarrollo.mjs`, `conexion.mjs`, `claves.mjs` | `scripts/lib/dev-target.mjs`, `connection.mjs`, `keys.mjs` |
| `supabase/certificados/LEEME.md` | `supabase/certificates/README.md` |
| `e2e/sitio-publico.spec.ts`, `tiempo-real.spec.ts`, `instalable.spec.ts`, `accesibilidad.spec.ts` | `e2e/public-site.spec.ts`, `realtime.spec.ts`, `installable.spec.ts`, `accessibility.spec.ts` |

## Environment variables

| Before | After |
|---|---|
| `SUPABASE_REF_DESARROLLO` | `SUPABASE_DEV_REF` |
| `SUPABASE_DB_URL_DESARROLLO` | `SUPABASE_DEV_DB_URL` |
| `SUPABASE_REF_PRODUCCION` | `SUPABASE_PROD_REF` |

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` do not change.

## App constants

| Before | After |
|---|---|
| `NOMBRE_APP` | `APP_NAME` (value `'Rumbo'`) |
| `ZONA_HORARIA_POR_DEFECTO` | `DEFAULT_TIME_ZONE` |
| `LOCALIDAD_POR_DEFECTO` | `DEFAULT_TOWN` |
| `COLOR_TEMA`, `COLOR_FONDO` | `THEME_COLOR`, `BACKGROUND_COLOR` |
| cache tags `conductores:{id}`, `conductor:{id}`, `guardias:{id}`, `tarifas:{id}`, `viajes:{id}`, `disponibilidades:{id}` | `drivers:{townId}`, `driver:{driverId}`, `duty-shifts:{townId}`, `fares:{townId}`, `shared-rides:{townId}`, `availabilities:{townId}` |
| View Transition classes `aparecer`, `desaparecer` | `appear`, `disappear` (`nav-forward`, `nav-back` and `morph` stay) |
