# Glossary and language rules

## Language rules

- **Everything in English:** code identifiers, file and folder names, database objects (tables, columns, enums, functions, policies, constraints, triggers, buckets), comments, test names, scripts, environment variables, CI, commit messages and documentation.
- **Spanish (rioplatense) only for what the end user sees:** UI copy, page titles and metadata, WhatsApp messages, error messages shown in the UI, and user-visible URLs.
- **User-visible URLs stay in Spanish** because they are part of the UI: `/totoras/guardias`, `/totoras/ajustes`, `/totoras/conductores/ana-perez`, `/totoras/viajes`, `/totoras/tarifas`, `?servicio=…`, `?mes=…`. Route *parameters* are internal and go in English (`[town]`, `[slug]`).
- **Seed data stays in Spanish** (names, places, service names), because it is content shown in the UI. Data slugs (`dentro-del-pueblo`) are content too.
- SQL exception messages are internal and go in English. The app maps error codes to Spanish UI messages.
- Git history is not rewritten. From now on, commits use English Conventional Commits.

## Domain terms

| Spanish (UI) | English (code) |
|---|---|
| localidad, pueblo | town |
| conductor, remisero | driver |
| pasajero | passenger |
| calificación (estrellas, de 1 a 5) | rating (`score`, 1 to 5) |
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
| auto particular, viaje en auto particular | carpool |
| aporte (por persona, para gastos) | contribution |
| sumarse (a un viaje) | join |
| colectivo | bus |
| empresa (de colectivos) | bus company |
| parada | (bus) stop |
| salida (de un colectivo) | (bus) trip |
| tipo de día (hábiles, sábados, domingos y feriados) | service day (`weekday`, `saturday`, `sunday`) |
| feriado | holiday |
| ida / vuelta | there / back |
| precio del boleto, boleto (de colectivo) | bus fare (`bus_fares`) |
| boletos solo en efectivo | `cash_only` (of a bus company) |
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
| ajustes | settings |
| apariencia, tema (claro / oscuro / automático) | theme (`light` / `dark` / `system`) |
| localidad elegida | current town |
| accesos directos | shortcuts |
| pedido de viaje, pedir un remis | ride request, request a ride |
| ¿Dónde te buscamos? (dirección de salida) / ¿A dónde vas? | `origin` / `destination` |
| pasajeros (cuántos viajan) | `passengers` |
| buscando, aceptado, cancelado (estado del pedido) | `open`, `accepted`, `cancelled` (`ride_request_status`) |
| vencido (pedido que nadie aceptó a tiempo) | expired (derived from `expires_at`, not stored) |
| aceptar / tomar un pedido | accept |
| avisos, notificaciones | notifications |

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
| (new, no Spanish name) | `driver_ratings` |
| └ | `driver_id`, `score`, `created_at` |
| (new) | `bus_companies`, `bus_stops`, `bus_trips`, `bus_trip_stops`, `holidays` (spec `2026-11-30-bus-schedules-design.md`) |
| (new) | `carpools` (spec `2026-11-30-carpools-design.md`) |
| (new) | `bus_fares` (`company_id`, `town_id`, `destination_locality`, `price`, `updated_on`) and `bus_companies.cash_only` (spec `2026-11-30-bus-schedules-design.md`) |
| (new) | `ride_requests`, `ride_request_contacts`; enum `ride_request_status` (spec `2026-11-30-ride-requests-design.md`) |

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
| (new) | `public.driver_rating_summaries(p_town_id)` returns `driver_id, average_score, rating_count` |
| (new) | `public.create_ride_request(p_town_id, p_origin, p_destination, p_passengers, p_notes, p_contact_name, p_contact_phone)` returns the request id |
| (new) | `public.open_ride_requests()` returns `id, origin, destination, passengers, notes, created_at, expires_at` |
| (new) | `public.accept_ride_request(p_request_id)` returns `accepted`, `taken`, `cancelled`, `expired`, `not-found` or `forbidden` |
| (new) | `private.broadcast_ride_request_change()` (trigger; Broadcast topics `ride-requests:{townId}` and `ride-request:{requestId}`) |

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

## Code API

Old exported names and their English replacements, module by module. Plans written before the translation use the old names: map them with these tables. Object fields follow the database columns in camelCase (`town.name`, `driver.photoPath`, `ride.departsAt`, `fare.updatedAt`).

### `src/lib/domain/`

| Before | After |
|---|---|
| `zona-horaria.ts`: `FechaLocal` `{ anio, mes, dia }`, `PartesLocales` `{ …, hora, minuto }` | `time-zone.ts`: `LocalDate` `{ year, month, day }`, `LocalParts` `{ …, hour, minute }` |
| `partesLocales`, `aFechaIso`, `desdeFechaIso`, `sumarDias`, `offsetMinutos`, `instanteDesdeLocal` | `localParts`, `toIsoDate`, `fromIsoDate`, `addDays`, `offsetMinutes`, `instantFromLocal` |
| `turnos.ts`: `Franja` (`'dia' \| 'noche'`), `Turno` `{ fecha, franja }`, `ConfigTurnos` `{ zonaHoraria, inicioTurnoDia, inicioTurnoNoche }` | `shifts.ts`: `ShiftPeriod` (`'day' \| 'night'`), `Shift` `{ date, period }`, `ShiftConfig` `{ timeZone, dayShiftStart, nightShiftStart }` |
| `minutosDesdeHora`, `turnoActual`, `rangoTurno` (`{ inicio, fin }`), `siguienteTurno`, `proximoCambioDeTurno` | `minutesFromTime`, `currentShift`, `shiftRange` (`{ start, end }`), `nextShift`, `nextShiftChange` |
| `guardias.ts`: `etiquetaFranja`, `buscarTurno`, `GuardiaProxima` `{ fecha, franja, inicio, fin }`, `proximasGuardias` | `duty-shifts.ts`: `periodLabel`, `findShift`, `UpcomingDutyShift` `{ date, period, start, end }`, `upcomingDutyShifts` |
| `calendario.ts`: `esMesValido`, `mesDeFecha`, `sumarMeses`, `rangoDelMes` (`{ desde, hasta }`), `nombreDelMes`, `DiaAgenda` `{ fecha, dia, turnos: { dia, noche } }`, `diasDelMes` | `calendar.ts`: `isValidMonth`, `monthOfDate`, `addMonths`, `monthRange` (`{ from, to }`), `monthName`, `CalendarDay` `{ date, dayOfMonth, shifts: { day, night } }`, `daysOfMonth` |
| `contacto.ts`: `primerNombre`, `linkLlamada`, `linkWhatsApp`, `mensajeContacto({ nombreConductor, nombreApp })`, `mensajeReservaViaje({ nombreConductor, destino, saleAt, lugares, zonaHoraria })`, `numeroWhatsApp({ telefono, whatsapp })` | `contact.ts`: `firstName`, `callLink`, `whatsAppLink`, `contactMessage({ driverName, appName })`, `rideBookingMessage({ driverName, destination, departsAt, seats, timeZone })`, `whatsAppNumber({ phone, whatsapp })` |
| `directorio.ts`: `servicioDesdeBusqueda`, `filtrarPorServicio`, `serviciosConConductores` | `directory.ts`: `serviceFromSearch`, `filterByService`, `servicesWithDrivers` |
| `disponibilidad.ts`: `OPCIONES_DISPONIBILIDAD` (`'1h' \| '2h' \| '4h' \| 'hasta-cambio'`), `OpcionDisponibilidad`, `MAXIMO_DISPONIBILIDAD_MS`, `calcularDisponibleHasta`, `estaDisponible` | `availability.ts`: `AVAILABILITY_OPTIONS` (`'1h' \| '2h' \| '4h' \| 'until-shift-change'`), `AvailabilityOption`, `MAX_AVAILABILITY_MS`, `computeAvailableUntil`, `isAvailable` |
| `disponibles.ts`: `MapaDisponibles`, `CambioDisponibilidad` (`tipo: 'alta' \| 'baja'`), `EventoRealtime`, `mapaDesde`, `interpretarEvento`, `aplicarCambio`, `idsVigentes`, `msHastaProximoVencimiento` | `available-now.ts`: `AvailabilityMap`, `AvailabilityChange` (`type: 'add' \| 'remove'`), `RealtimeEvent`, `toAvailabilityMap`, `parseRealtimeEvent`, `applyChange`, `activeDriverIds`, `msUntilNextExpiry` |
| `formato.ts`: `formatearPrecio`, `fechaLarga`, `horaCorta`, `textoAntiguedad`, `textoVehiculo({ marca, modelo, color, lugares })`, `iniciales`, `capitalizar` | `format.ts`: `formatPrice`, `longDate`, `shortTime`, `ageText`, `vehicleText({ make, model, color, seats })`, `initials`, `capitalize` |
| `navegacion.ts`: `SECCIONES` `{ segmento, etiqueta }`, `Seccion`, `rutaSeccion`, `seccionActiva` | `navigation.ts`: `SECTIONS` `{ segment, label }` (segments stay Spanish), `Section`, `sectionPath`, `activeSection` |
| `slug.ts`: `LARGO_MAXIMO_SLUG`, `slugify`, `slugUnico`, `esSlugValido` | `slug.ts`: `MAX_SLUG_LENGTH`, `slugify`, `uniqueSlug`, `isValidSlug` |
| `tarifas.ts`: `DIAS_TARIFA_DESACTUALIZADA`, `antiguedadTarifa` (`{ dias, desactualizada }`), `Tarifa` `{ destinoId, conductorId, precio, actualizadoAt }`, `TarifaParaDestino` `{ destinoId, tarifa, esReferencia }`, `resolverTarifas(destinoIds, propias, base)` | `fares.ts`: `STALE_FARE_DAYS`, `fareAge` (`{ days, stale }`), `Fare` `{ destinationId, driverId, price, updatedAt }`, `DestinationFare` `{ destinationId, fare, isReference }`, `resolveFares(destinationIds, own, base)` |
| `telefono.ts`: `normalizarTelefonoAR(entrada, { celular })`, `formatearTelefono`, `esCelularAR` | `phone.ts`: `normalizeArPhone(input, { mobile })`, `formatPhone`, `isArMobile` |
| `viajes.ts`: `viajesVigentes`, `agruparPorDia` (`{ fecha, viajes }`), `textoLugares`, `MAXIMO_LUGARES_POR_RESERVA`, `opcionesLugares` | `shared-rides.ts`: `upcomingRides`, `groupByDay` (`{ date, rides }`), `seatsText`, `MAX_SEATS_PER_BOOKING`, `seatOptions` |

### `src/lib/data/`, `src/lib/supabase/` and the rest of `src/lib/`

| Before | After |
|---|---|
| `localidades.ts`: `obtenerLocalidad`, `listarSlugsLocalidades`, `obtenerLocalidadOFallar` | `towns.ts`: `getTown`, `listTownSlugs`, `getTownOrNotFound` |
| `conductores.ts`: `listarConductores`, `obtenerConductor` | `drivers.ts`: `listDrivers`, `getDriver` |
| `guardias.ts`: `obtenerTurnos(localidad, desde, hasta)` | `duty-shifts.ts`: `getDutyShifts(town, from, to)` |
| `tarifas.ts`: `obtenerTarifas` (`{ destinos, tarifas }`) | `fares.ts`: `getFares` (`{ destinations, fares }`) |
| `viajes.ts`: `listarViajes` | `shared-rides.ts`: `listSharedRides` |
| `disponibilidades.ts`: `listarDisponibilidades` | `availabilities.ts`: `listAvailabilities` |
| `servicios.ts`: `listarServicios` | `services.ts`: `listServices` |
| `fotos.ts`: `BUCKET_FOTOS`, `urlPublicaFoto` | `photos.ts`: `DRIVER_PHOTOS_BUCKET`, `publicPhotoUrl` |
| `columnas.ts`: `COLUMNAS_CONDUCTOR_PUBLICO`, `SELECCION_CONDUCTOR`, `SELECCION_VIAJE`, `COLUMNAS_LOCALIDAD` | `columns.ts`: `PUBLIC_DRIVER_COLUMNS`, `DRIVER_SELECT`, `SHARED_RIDE_SELECT`, `TOWN_COLUMNS` |
| `mapeos.ts`: `aLocalidad`, `aConductorPublico`, `resumirConductor`, `aTurnoPublico`, `aTarifa`, `aViajePublico`, `aDisponibilidad` (rows `FilaLocalidad`, `FilaConductor`, `FilaTurnoPublico`, `FilaTarifa`, `FilaViaje`, `FilaDisponibilidad`) | `mappers.ts`: `toTown`, `toPublicDriver`, `summarizeDriver`, `toPublicDutyShift`, `toFare`, `toPublicSharedRide`, `toAvailability` (rows `TownRow`, `DriverRow`, `PublicDutyShiftRow`, `FareRow`, `SharedRideRow`, `AvailabilityRow`) |
| `tipos.ts`: `Localidad`, `Servicio`, `Vehiculo`, `ConductorPublico`, `ConductorResumen`, `TurnoPublico`, `Destino`, `TarifasLocalidad`, `ViajePublico`, `Disponibilidad` | `types.ts`: `Town`, `Service`, `Vehicle`, `PublicDriver`, `DriverSummary`, `PublicDutyShift`, `Destination`, `TownFares`, `PublicSharedRide`, `Availability` |
| `tags.localidades()`, `tags.servicios()`, `tags.conductores`, `tags.conductor`, `tags.guardias`, `tags.tarifas`, `tags.viajes`, `tags.disponibilidades` | `tags.towns()` (`'towns'`), `tags.services()` (`'services'`), `tags.drivers`, `tags.driver`, `tags.dutyShifts`, `tags.fares`, `tags.sharedRides`, `tags.availabilities` |
| `supabase/publico.ts`: `crearClientePublico` | `supabase/public.ts`: `createPublicSupabaseClient` |
| `supabase/servidor.ts`: `crearClienteServidor` | `supabase/server.ts`: `createServerSupabaseClient` |
| `supabase/navegador.ts`: `crearClienteNavegador` | `supabase/browser.ts`: `createBrowserSupabaseClient` |
| `env.ts`: `EnvPublico`, `leerEnvPublico`, `envPublico` | `env.ts`: `PublicEnv`, `parsePublicEnv`, `publicEnv` |
| `tiempo.ts`: `ahoraEnServidor`, `horaDeReferencia` | `time.ts`: `serverNow`, `referenceTime` |
| `config/seguridad.ts`: `Cabecera`, `OpcionesSeguridad` `{ supabaseUrl, desarrollo }`, `construirCsp`, `cabecerasSeguridad` | `config/security.ts`: `Header`, `SecurityOptions` `{ supabaseUrl, development }`, `buildCsp`, `securityHeaders` |
| `config/icono.tsx`: `dibujarIcono` | `config/icon.tsx`: `drawIcon` |

### `src/components/`

| Before | After |
|---|---|
| `avatar-conductor.tsx`: `AvatarConductor({ nombre, fotoPath, tamano: 'chico' \| 'grande', idTransicion })` | `driver-avatar.tsx`: `DriverAvatar({ name, photoPath, size: 'small' \| 'large', transitionId })` (shared element name `driver-photo-{id}`) |
| `botones-contacto.tsx`: `BotonesContacto({ nombre, telefono, whatsapp, mensaje })` | `contact-buttons.tsx`: `ContactButtons({ name, phone, whatsapp, message })` |
| `disponibles-ahora.tsx`: `DisponiblesAhora({ localidadId, localidadSlug, zonaHoraria, conductores, iniciales })`, `data-conexion` | `available-now.tsx`: `AvailableNow({ townId, townSlug, timeZone, drivers, initial })`, `data-connection` (`connecting`, `connected`, `reconnecting`) |
| `esqueleto.tsx`: `Esqueleto` | `skeleton.tsx`: `Skeleton` |
| `estado-vacio.tsx`: `EstadoVacio({ titulo })` | `empty-state.tsx`: `EmptyState({ title })` |
| `filtro-servicios.tsx`: `FiltroServicios({ localidad, servicios, activo })` | `service-filter.tsx`: `ServiceFilter({ town, services, active })` |
| `lista-tarifas.tsx`: `ListaTarifas({ destinos, filas, referencia, marcarReferencia })` | `fare-list.tsx`: `FareList({ destinations, rows, referenceTime, markReference })` |
| `navegacion-localidad.tsx`: `NavegacionLocalidad({ localidad })` | `town-navigation.tsx`: `TownNavigation({ town })` |
| `proximas-guardias.tsx`: `ProximasGuardias({ guardias, zonaHoraria })` | `upcoming-duty-shifts.tsx`: `UpcomingDutyShifts({ shifts, timeZone })` |
| `selector-reserva.tsx`: `SelectorReserva({ nombreConductor, telefono, whatsapp, destino, saleAt, lugaresLibres, zonaHoraria })` | `booking-picker.tsx`: `BookingPicker({ driverName, phone, whatsapp, destination, departsAt, availableSeats, timeZone })` |
| `tarjeta-conductor.tsx`: `TarjetaConductor({ localidad, conductor })` | `driver-card.tsx`: `DriverCard({ town, driver })` |
| `tarjeta-viaje.tsx`: `TarjetaViaje({ viaje, localidad, zonaHoraria, mostrarFecha })` | `shared-ride-card.tsx`: `SharedRideCard({ ride, town, timeZone, showDate })` |
| `transicion-pagina.tsx`: `TransicionPagina`, `HACIA_ADELANTE`, `HACIA_ATRAS` | `page-transition.tsx`: `PageTransition`, `NAV_FORWARD`, `NAV_BACK` |

### Routes, styles and scripts

| Before | After |
|---|---|
| `src/app/[localidad]/disponibles.tsx` `Disponibles`, `guardia-ahora.tsx` `GuardiaAhora`, `proximos-viajes.tsx` `ProximosViajes` | `src/app/[town]/available-drivers.tsx` `AvailableDrivers`, `on-duty-now.tsx` `OnDutyNow`, `upcoming-rides.tsx` `UpcomingRides` |
| CSS tokens `--color-fondo`, `--color-texto`, `--color-acento` (`bg-fondo`, `text-texto`, `bg-acento`) | `--color-background`, `--color-foreground`, `--color-accent` (`bg-background`, `text-foreground`, `bg-accent`) |
| Motion tokens `--duracion-rapida/media/lenta`, `--curva-salida`, `--curva-entrada` | `--duration-fast/medium/slow`, `--easing-out`, `--easing-in` |
| `scripts/e2e-disponibilidad.mjs <prender\|apagar>` | `scripts/e2e-availability.mjs <on\|off>` |
| `scripts/supabase-desarrollo.mjs --guardar-en` | `scripts/supabase-dev.mjs --save-to` |
| `scripts/lib`: `leerDestinoDesarrollo`, `conectarDesarrollo`, `elegirClavePublicable`, `analizarTap`, `extraerLineasTap`, `verificarAislamiento` | `readDevTarget`, `connectDev`, `pickPublishableKey`, `parseTap`, `extractTapLines`, `checkIsolation` |

## Sign-in (plan 3, email + password)

New names, with no Spanish predecessor. Native Supabase email + password (spec 9.1; plan 3, "Update (2026-11-29)").

### Domain terms

| Spanish (UI) | English (code) |
|---|---|
| ingresar, iniciar sesión | sign in |
| salir, cerrar sesión | sign out |
| crear cuenta | sign up |
| confirmar el email | confirm the email |
| olvidé mi contraseña, recuperar la contraseña | password reset, recovery |
| contraseña nueva | new password |
| enlace (del mail) | email link |

### Routes

User-visible URLs stay in Spanish; the route handler of the email links is internal, so it goes in English.

| Route | What it is |
|---|---|
| `/ingresar` (`?volver=`, `?error=enlace`) | Sign-in form; `SIGN_IN_PATH` |
| `/crear-cuenta` (`?volver=`) | Sign-up form; `SIGN_UP_PATH`, `signUpPath`. The return path goes on to the confirmation email link |
| `/recuperar` | Asks for the recovery email; `PASSWORD_RESET_PATH` |
| `/nueva-contrasena` | New password, with the session the recovery link opened; `NEW_PASSWORD_PATH` |
| `/registro` | Driver self-registration; `REGISTRATION_PATH` |
| `/reclamar/[token]` | Invitation claim (spec 9.3); signed out, it links to `/ingresar` and `/crear-cuenta` with the return path |
| `/panel`, `/admin/conductores` | Where sign-in sends a driver and the admin; `PANEL_PATH`, `ADMIN_HOME_PATH` |
| `/auth/confirmar` (`?token_hash=&type=&next=` or `?code=&next=`) | Route handler of the email links; `CONFIRM_PATH` |

### Code

| Module | Exports |
|---|---|
| `src/lib/auth/return-path.ts` | `SIGN_IN_PATH`, `SIGN_UP_PATH`, `PASSWORD_RESET_PATH`, `NEW_PASSWORD_PATH`, `REGISTRATION_PATH`, `PANEL_PATH`, `ADMIN_HOME_PATH`, `SignInError` (`'enlace'`), `safeReturnPath`, `signInPath`, `signUpPath`, `postSignInPath` |
| `src/lib/auth/session.ts` | `Role`, `User`, `currentUser`, `requireUser`, `requireAdmin`, `userFromClient` |
| `src/lib/auth/destination.ts` | `resolveDestination`, `redirectIfSignedIn` |
| `src/lib/auth/actions.ts` | `signOut` |
| `src/lib/auth/forms.ts` | `AUTH_FORM_FIELDS` (`email`, `password`, `confirmPassword`, `returnTo`), `PASSWORD_MIN_LENGTH`, `PASSWORD_HINT`, `AuthFormState`, `INITIAL_AUTH_FORM_STATE`, `typedEmail`, `failedFields` |
| `src/lib/auth/errors.ts` | `AuthErrorLike`, `AUTH_MESSAGES`, `signInFailure`, `signUpResult`, `passwordUpdateFailure` |
| `src/lib/auth/confirm.ts` | `CONFIRM_PATH`, `ConfirmationType` (`'email' \| 'recovery'`), `Confirmation`, `parseConfirmation`, `confirmRedirectUrl` |
| `src/lib/auth/origin.ts` | `requestOrigin` |
| `src/lib/validation/auth.ts` | `PASSWORD_MAX_BYTES`, `passwordSchema`, `SignInData`, `SignUpData`, `readSignInForm`, `readSignUpForm`, `readPasswordResetForm`, `readNewPasswordForm` |
| Server Actions | `signInWithEmail` (`src/app/ingresar/actions.ts`), `signUpWithEmail` (`crear-cuenta/actions.ts`), `requestPasswordReset` (`recuperar/actions.ts`), `updatePassword` (`nueva-contrasena/actions.ts`) |
| Form components | `SignInForm`, `SignUpForm`, `PasswordResetForm`, `NewPasswordForm` (next to their pages) |
| `src/components/` | `auth-page.tsx`: `AuthPage`; `forms/field.tsx`: `Field`; `forms/submit-button.tsx`: `SubmitButton`; `forms/result-notice.tsx`: `ResultNotice` |
| Supabase | `supabase/templates/confirmation.html`, `recovery.html` (not pushed until there is a custom SMTP) |
| E2E | `e2e/support/session.ts`: `TestUser`, `TEST_USER_EMAILS`, `testUserPassword`, `signIn` |

## Ride requests (spec `2026-11-30-ride-requests-design.md`)

### Routes

| Route | What it is |
|---|---|
| `/[town]/pedir` | "Pedí un remis": the request form (signed in) |
| `/[town]/pedir/[id]` | The passenger's request: searching, accepted, expired or cancelled, live |
| `/panel/pedidos` | "Pedidos" of the driver dashboard: open requests and the ones the driver accepted |

### Code

| Module | Exports |
|---|---|
| `src/lib/domain/ride-requests.ts` | `MAX_RIDE_REQUEST_PASSENGERS`, `RIDE_REQUEST_WAIT_MINUTES`, `RideRequestStatus`, `RideRequestState` (`searching`, `accepted`, `cancelled`, `expired`), `rideRequestState`, `ACCEPT_OUTCOMES`, `AcceptOutcome`, `isAcceptOutcome`, `ACCEPT_FAILURE_MESSAGES`, `passengersText`, `minutesLeft`, `townRideRequestsTopic`, `rideRequestTopic`, `passengerToDriverMessage`, `driverToPassengerMessage` |
| `src/lib/validation/ride-request.ts` | `NewRideRequest`, `readRideRequestForm`, `readRideRequestIdForm`, `isRideRequestId` |
| `src/lib/data/ride-requests.ts` | `RideRequestDriver`, `PassengerRideRequest`, `OpenRideRequest`, `AcceptedRideRequest`, `RideRequestContact`, `getOwnRideRequest`, `RideRequestSnapshot`, `getOwnRideRequestSnapshot`, `getLatestOwnRideRequest`, `getOpenOwnRideRequest`, `getLastRideRequestContact`, `listOpenRideRequests`, `getSessionOpenRideRequests`, `listAcceptedRideRequests` |
| `src/lib/browser/active-ride-request.ts` | `StoredRideRequest`, `ACTIVE_RIDE_REQUEST_KEY` (`'rumbo-ride-request'`), `parseStoredRideRequest`, `readStoredRideRequest`, `subscribeToStoredRideRequest`, `rememberRideRequest`, `forgetRideRequest` |
| `src/lib/browser/notifications.ts` | `NotificationSupport`, `notificationSupport`, `subscribeToNotificationSupport`, `enableNotifications`, `AppNotification`, `notify` (service worker `public/sw.js`) |
| `src/components/` | `active-ride-request.tsx`: `ActiveRideRequest` (the popup, root layout); `live-refresh.tsx`: `useBroadcastChanges`, `useDueAt`, `useLiveRefresh`, `LiveRefresh`, `ConnectionState`; `notification-toggle.tsx`: `NotificationToggle`; `ride-request-route.tsx`: `RideRequestRoute` |
| Server Actions | `requestRide`, `cancelRideRequest`, `getRideRequestStatus` (read-only, `RideRequestStatusSummary`) (`src/app/[town]/pedir/actions.ts`), `acceptRideRequest` (`src/app/panel/pedidos/actions.ts`) |
| Route components | `RideRequestForm`, `CancelRequest`, `RequestAlert`, `RememberRequest` (`src/app/[town]/pedir/`), `OpenRequestList` (`src/app/panel/pedidos/`), `RideRequestAlerts` (`src/app/panel/`), `RequestRideEntry` (`src/app/[town]/`) |
| E2E | `e2e/ride-requests.spec.ts`; fixture `clearRideRequests` (`scripts/e2e-fixtures.mjs clear-ride-requests <user@test.local>`) |
