# Rumbo — Diseño del MVP

- **Fecha:** 2026-11-29
- **Estado:** borrador para revisión
- **Nombre:** Rumbo (decidido el 2026-11-29; antes era "transporte", provisorio).

## 1. Contexto y objetivo

En pueblos como Totoras (Santa Fe) no hay apps de transporte. Existen remises y particulares que hacen viajes largos, pero no hay una forma práctica de saber qué remis está disponible, cuánto cobra ni cómo contactarlo. La información de guardias se publica una vez por mes como imagen en una cuenta de Instagram del pueblo, y servicios nuevos (por ejemplo un "remis compartido" Totoras → Rosario) casi no se conocen.

**Objetivo del MVP:** una app web, mobile first, donde cualquier persona del pueblo pueda ver al instante quién está de guardia, quién está disponible, los perfiles y precios de los conductores y los viajes compartidos publicados, y contactar a un conductor con un toque (llamada o WhatsApp).

**Criterio de éxito:** un producto lo bastante pulido y confiable como para mostrárselo a las autoridades del pueblo, con la base preparada para crecer a pueblos vecinos.

**Naturaleza del proyecto:** proyecto personal, sin monetización.

## 2. Usuarios

| Usuario | Cuenta | Qué hace |
|---|---|---|
| Pasajero | No (MVP) | Consulta guardias, disponibles, perfiles, tarifas y viajes compartidos. Contacta por llamada o WhatsApp. |
| Conductor | Sí (Google) | Mantiene su perfil, se marca disponible, publica tarifas y viajes compartidos. |
| Admin | Sí (Google) | Carga y aprueba conductores, arma la grilla mensual de guardias, administra destinos y tarifa base. |

## 3. Alcance

### Incluido en el MVP
1. Directorio público por localidad: inicio, guardias, conductores, perfil, tarifas y viajes compartidos.
2. "De guardia ahora" y "Disponibles ahora", con actualización en tiempo real.
3. Contacto por llamada (`tel:`) y por WhatsApp (`wa.me`) con mensaje armado según el contexto.
4. Panel del conductor: perfil, foto, servicios, disponibilidad, tarifas, viajes compartidos y sus guardias.
5. Panel admin: alta de conductores, invitaciones, aprobación de registros, suspensión, grilla mensual de guardias, destinos y tarifa base.
6. Alta de conductores por dos vías: cargados por el admin y reclamados por invitación, o autoregistrados y aprobados por el admin.
7. App instalable (manifest PWA, sin modo offline).

### Fuera del MVP (etapas futuras, cada una con su propia spec)
- **Etapa 2:** cuentas de pasajero y puntajes/reseñas de pasajeros a conductores. Las reseñas son solo para conductores.
- **Etapa 3:** pedido de viaje desde la app con aceptación del conductor en tiempo real.
- Pagos, login por email, notificaciones push, modo offline, admins por localidad, gestión de localidades desde la UI.

## 4. Stack

| Capa | Elección | Motivo |
|---|---|---|
| Framework | Next.js (App Router), TypeScript estricto | Comunidad y ecosistema React. Server Components minimizan el JS en el cliente. |
| Backend / datos | Supabase en región `sa-east-1` (São Paulo): Postgres + RLS, Auth, Storage, Realtime | Todo en un solo servicio. Seguridad a nivel de base. Tiempo real listo para la etapa 3. |
| Hosting | Vercel Hobby, funciones en `gru1` (São Paulo) | Plataforma nativa de Next. Gratuito para uso personal no comercial. |
| Validación | Zod | Valida todos los datos que entran en el servidor. |
| Estilos | Tailwind CSS v4 + design tokens en variables CSS | Los tokens visuales y de movimiento se definen en la etapa `/design`. |
| Animación | `<ViewTransition>` de React, CSS (incluye scroll-driven animations) y Motion (`LazyMotion`) solo para gestos y física | Primero lo más liviano. |
| Tests | Vitest, pgTAP (`supabase test db`), Playwright + axe, Lighthouse CI | |
| CI/CD | GitHub (repo privado) + GitHub Actions + integración Git de Vercel | |

Supabase va en una **cuenta nueva** dedicada al proyecto, porque la cuenta actual ya usa sus 2 proyectos gratuitos. Esa cuenta aloja los proyectos **desarrollo** y **producción**. **Decisión del usuario (2026-11-29): no se usa Supabase local ni Docker; se trabaja siempre contra la nube.**

## 5. Arquitectura

- **Lecturas públicas:** Server Components que leen con un cliente de Supabase **sin cookies** (publishable key, rol `anon`, sujeto a RLS), para que las páginas públicas sean cacheables. El cliente con sesión (`@supabase/ssr`) solo se usa en `/panel`, `/admin` y las Server Actions. Los datos se cachean con tags por localidad y entidad (`conductores:{localidad}`, `conductor:{id}`, `guardias:{localidad}`, `tarifas:{localidad}`, `viajes:{localidad}`). Cada mutación invalida solo los tags afectados.
- **Turno actual:** se calcula en el servidor en cada request, con la hora local de la localidad (sección 8.1), sobre los turnos cacheados (tag `guardias:{localidad}`). Es un hueco dinámico dentro de la página cacheada, así que cambia justo a la hora del cambio de turno. Un caché que venciera en el cambio de turno no alcanza: `cacheLife` revalida en segundo plano y la primera visita después del cambio vería el turno anterior.
- **Escrituras:** Server Actions con la sesión del usuario, validadas con Zod y sujetas a RLS, también para el admin. Devuelven un resultado tipado (`{ ok: true, data } | { ok: false, error: { code, message } }`).
- **Clave secreta de Supabase:** no se usa en ningún momento mientras la app corre. Las operaciones que necesitan privilegios extra se hacen con funciones SQL acotadas (sección 9.3).
- **Tiempo real:** el cliente se suscribe a los cambios de la tabla `disponibilidades` de su localidad (Realtime Postgres Changes, respeta RLS) para "Disponibles ahora". Es una tabla aparte de `conductores` para que los eventos solo transporten `conductor_id`, `localidad_id` y `hasta`, y para que prender o apagar la disponibilidad no invalide el caché de los perfiles. Además usa un temporizador local para sacar de la lista a quien llega a `hasta`, ya que el vencimiento por tiempo no genera un evento en la base.
- **Sesión:** `@supabase/ssr` con cookies httpOnly, Secure y SameSite. `proxy.ts` solo refresca la sesión. La autorización se verifica de nuevo en cada página protegida y en cada Server Action, además de RLS.

## 6. Mapa de pantallas

Las URLs públicas incluyen la localidad. Mientras exista una sola, `/` redirige a `/totoras`.

| Ruta | Acceso | Contenido |
|---|---|---|
| `/[localidad]` | Público | De guardia ahora (destacado, con llamar y WhatsApp), disponibles ahora, próximos viajes compartidos |
| `/[localidad]/guardias` | Público | Calendario del mes con franjas día y noche, con el turno actual resaltado |
| `/[localidad]/conductores` | Público | Directorio con filtro por servicios |
| `/[localidad]/conductores/[slug]` | Público | Perfil: foto, vehículo, servicios, tarifas, próximas guardias, llamar y WhatsApp |
| `/[localidad]/viajes` | Público | Viajes compartidos próximos y botón de reserva por WhatsApp |
| `/[localidad]/tarifas` | Público | Tarifa base por destino |
| `/ingresar` | Público | Login con Google |
| `/registro` | Logueado sin perfil | Alta de conductor (queda pendiente) |
| `/reclamar/[token]` | Público, luego logueado | Tomar un perfil cargado por el admin |
| `/panel` | Conductor | Mi estado: botón "Estoy disponible" |
| `/panel/perfil` | Conductor | Datos, foto, vehículo, servicios |
| `/panel/tarifas` | Conductor | Precios por destino |
| `/panel/viajes` | Conductor | Publicar, duplicar, editar lugares y cancelar viajes compartidos |
| `/panel/guardias` | Conductor | Mis próximas guardias |
| `/admin/conductores` | Admin | Alta, invitaciones, aprobación de pendientes, suspensión, visibilidad |
| `/admin/guardias` | Admin | Grilla mensual de turnos y "copiar mes anterior" |
| `/admin/tarifas` | Admin | Destinos y tarifa base de la localidad |

Después del login, la app redirige según el caso: admin → `/admin/conductores`; conductor con perfil → `/panel`; usuario sin perfil de conductor → `/registro`.

## 7. Modelo de datos

Todas las tablas están en el esquema `public`, con RLS habilitado y `created_at` / `updated_at`.

### `localidades`
`id`, `slug` (único), `nombre`, `provincia`, `zona_horaria` (default `America/Argentina/Buenos_Aires`), `inicio_turno_dia` (time, default 06:00), `inicio_turno_noche` (time, default 22:00), `activa`.
Restricción: `inicio_turno_dia < inicio_turno_noche`.

### `perfiles`
`id` (= `auth.users.id`), `rol` (`conductor` | `admin`, default `conductor`).
Un trigger crea la fila al registrarse el usuario. **El rol solo se cambia por SQL**: no hay política de UPDATE para usuarios. El primer admin se asigna en el script inicial.

### `conductores`
`id`, `localidad_id`, `user_id` (nullable, único; null hasta que el perfil se reclama), `slug` (único por localidad), `nombre`, `foto_path`, `telefono` (E.164), `whatsapp` (E.164, nullable; si es null se usa `telefono`), `bio`, `vehiculo_marca`, `vehiculo_modelo`, `vehiculo_color`, `vehiculo_lugares`, `estado` (`pendiente` | `activo` | `suspendido`), `visible` (bool), `origen` (`admin` | `registro`), `consentimiento_at`.
- El conductor **no puede** modificar `estado`, `visible`, `localidad_id`, `user_id`, `origen`, `slug` ni `consentimiento_at`. Lo protege un trigger `BEFORE INSERT OR UPDATE`, porque el admin y los conductores comparten el rol `authenticated` y los privilegios por columna no los distinguen. En un INSERT de un no-admin, el trigger fuerza `estado = 'pendiente'`, `visible = false`, `origen = 'registro'`, `user_id = auth.uid()` y `consentimiento_at = now()`.
- El rol `anon` tiene SELECT solo sobre las columnas públicas. Quedan excluidas `user_id`, `origen` y `consentimiento_at`, así que las lecturas anónimas deben listar columnas (nunca `select *`).
- Restricción: `visible` implica `consentimiento_at IS NOT NULL`.

### `disponibilidades`
`conductor_id` (PK), `localidad_id`, `hasta` (timestamptz), `updated_at`.
- "Disponible ahora" ⇔ existe la fila, `hasta > now()` y el conductor está `activo` y `visible`.
- "Ya no estoy disponible" borra la fila.
- Es la tabla publicada en Realtime.

### `servicios` y `conductor_servicios`
Catálogo (`id`, `slug`, `nombre`, `icono`) y tabla de relación (`conductor_id`, `servicio_id`).
Semilla inicial editable por SQL: dentro del pueblo, larga distancia, aeropuerto, viajes compartidos, mascotas, equipaje grande, accesible.

### `turnos_guardia`
`id`, `localidad_id`, `fecha` (date), `franja` (`dia` | `noche`), `conductor_id`.
Único: (`localidad_id`, `fecha`, `franja`). El turno `noche` de la fecha D va desde `inicio_turno_noche` de D hasta `inicio_turno_dia` de D+1.

### `destinos`
`id`, `localidad_id`, `nombre`, `orden`. Ejemplos editables: dentro del pueblo, Rosario, aeropuerto de Rosario, Cañada de Gómez.

### `tarifas`
`id`, `localidad_id`, `destino_id`, `conductor_id` (nullable; null = tarifa base de la localidad), `precio` (entero, pesos), `nota`, `actualizado_at`.
Único: `UNIQUE NULLS NOT DISTINCT (destino_id, conductor_id)`, que también impide dos tarifas base para el mismo destino.

**Consistencia de localidad:** `turnos_guardia`, `tarifas`, `viajes_compartidos` y `disponibilidades` referencian a `conductores (id, localidad_id)`, y `tarifas` además a `destinos (id, localidad_id)`, con claves foráneas compuestas. Así un turno o una tarifa nunca mezcla localidades.

### `viajes_compartidos`
`id`, `localidad_id`, `conductor_id`, `origen`, `destino`, `sale_at` (timestamptz), `lugares_total`, `lugares_libres`, `precio_por_persona`, `punto_encuentro`, `notas`, `estado` (`publicado` | `cancelado`).
Restricciones: `0 <= lugares_libres <= lugares_total`. "Completo" no es un estado: se deriva de `lugares_libres = 0`.

### `invitaciones`
`id`, `conductor_id`, `token_hash` (SHA-256), `expira_at` (creación + 7 días), `usado_at`, `creado_por`.
Al generar una invitación nueva se invalidan las anteriores de ese conductor.

### `intentos_reclamo`
`user_id`, `creado_at`, `exitoso`. Se usa para limitar los intentos de reclamo (sección 9.3).

### Storage
Bucket `fotos-conductores` con lectura pública. Ruta: `{conductor_id}/{uuid}.webp`. Insertar, leer metadatos, actualizar y borrar requiere ser el dueño del conductor o admin. El upsert necesita las tres políticas: INSERT, SELECT y UPDATE.

## 8. Reglas de negocio

### 8.1 De guardia ahora
Con `t` = hora actual en la `zona_horaria` de la localidad y `hoy` = fecha local:
- `inicio_turno_dia <= t < inicio_turno_noche` → turno (`hoy`, `dia`)
- `t >= inicio_turno_noche` → turno (`hoy`, `noche`)
- `t < inicio_turno_dia` → turno (`hoy − 1`, `noche`)

Es una función pura en TypeScript, con tests de bordes: 05:59, 06:00, 21:59, 22:00, 23:59, 00:00 y cambio de mes y de año. Si el turno no está cargado, se muestra "No hay guardia cargada para este turno" y se destacan los disponibles. La "próxima guardia" de un conductor es el primer turno suyo cuyo fin es posterior a la hora actual.

### 8.2 Disponibilidad
El conductor elige entre 1 h, 2 h, 4 h o "hasta el próximo cambio de turno". La app guarda `disponibilidades.hasta` (upsert), con un máximo de 12 h. "Ya no estoy disponible" borra la fila. No hace falta ningún proceso de limpieza: el estado se calcula comparando con la hora actual.

### 8.3 Tarifas
Para cada destino, el perfil del conductor muestra su tarifa propia o, si no tiene, la tarifa base marcada como "tarifa de referencia". Toda tarifa muestra "actualizado hace X días". Si pasaron más de 60 días, se marca "puede estar desactualizada".

### 8.4 Viajes compartidos
- Se publican eligiendo una o varias fechas, y se crea una fila por fecha. Existe un botón "duplicar".
- Son visibles mientras `estado = 'publicado' AND sale_at > now()`.
- El conductor ajusta `lugares_libres` a mano.
- La reserva es por WhatsApp con un mensaje armado que incluye destino, fecha, hora y cantidad de lugares.

### 8.5 Visibilidad y consentimiento
- Un conductor cargado por el admin nace `activo` con `visible = false`.
- Pasa a visible cuando reclama su invitación y acepta publicar sus datos (`consentimiento_at`), o cuando el admin marca que dio su consentimiento.
- Un conductor autoregistrado da su consentimiento al registrarse y nace `pendiente`.
- **El calendario de guardias muestra nombre y teléfono del conductor de turno aunque el perfil no sea visible**, porque esa información ya se publica oficialmente. Lo que no se muestra es el perfil completo.
  - Para habilitar esto se usa la función de solo lectura `turnos_publicos(localidad_slug text, desde date, hasta date)`: `SECURITY DEFINER`, `search_path` fijo, `EXECUTE` otorgado a `anon` y `authenticated`, con un rango máximo de 62 días. Devuelve `fecha`, `franja`, `conductor_id`, `nombre`, `telefono`, `whatsapp`, y `slug` y `foto_path` solo si el conductor es visible. Excluye conductores `suspendidos`.
  - Es un endpoint público intencional y acotado. RLS sobre `conductores` no cambia.
  - No se usa una vista `security_invoker`, porque aplicaría el RLS del anónimo y ocultaría a los conductores no visibles.
- **Datos iniciales:** durante el desarrollo se usan datos ficticios. Los datos reales se cargan recién con el consentimiento de cada conductor o la validación del admin.

### 8.6 Contacto
- Teléfonos validados y normalizados a E.164 (`libphonenumber-js`, región AR). Un número argentino escrito sin "15" ni "9" no permite saber si es celular, así que el formulario pregunta "¿Es celular?" (por defecto sí). El número de WhatsApp siempre se guarda como celular (`+549…`).
- Links: `tel:+549…` y `https://wa.me/549…?text=…`.
- Mensajes por defecto:
  - Perfil o guardia: "Hola {nombre}, te escribo desde {app}. Necesito un remis."
  - Viaje compartido: "Hola {nombre}, quiero reservar {n} lugar(es) para el viaje a {destino} del {fecha} a las {hora}."

## 9. Autenticación y autorización

### 9.1 Login
Solo con **Google OAuth** (Supabase Auth). No hay login por email en el MVP, así que no hace falta SMTP ni captcha. En el proyecto de desarrollo existe además login con contraseña, solo para usuarios de prueba de los tests E2E. Está deshabilitado en producción.

### 9.2 Matriz de permisos (RLS)

| Recurso | Anónimo | Conductor | Admin |
|---|---|---|---|
| localidades, servicios, destinos | leer | leer | todo |
| conductores | leer activos y visibles; datos de guardia vía `turnos_publicos()` | leer los públicos y el propio; editar el propio (columnas permitidas) | todo |
| conductor_servicios | leer de visibles | gestionar los propios | todo |
| turnos_guardia | leer | leer | todo |
| tarifas | leer de base y de visibles | gestionar las propias | todo |
| viajes_compartidos | leer publicados futuros de visibles | gestionar los propios | todo |
| disponibilidades | leer las de visibles | gestionar la propia | todo |
| invitaciones, intentos_reclamo | nada | nada (solo vía función) | crear y leer invitaciones |
| perfiles | nada | leer el propio | leer todos |

Reglas de implementación:
- Las políticas usan `TO anon` / `TO authenticated` junto con predicados de pertenencia (`(select auth.uid())`).
- Los UPDATE llevan `USING` y `WITH CHECK`.
- El chequeo de admin es una función `private.es_admin()` que lee `perfiles`, en el esquema no expuesto `private`, con `search_path` fijo. Lo mismo para `private.mi_conductor()` y `private.mi_conductor_editable()` (esta última devuelve null si el conductor está suspendido).
- Un conductor `suspendido` no puede escribir nada.
- Nunca se usa `user_metadata` para autorizar.
- **Permisos explícitos:** las tablas nuevas no se exponen solas a la Data API. Cada migración declara sus `GRANT`.
- **Funciones:** la primera migración revoca por defecto `EXECUTE` a `PUBLIC` sobre funciones nuevas. Las funciones `SECURITY DEFINER` en `public` son endpoints RPC intencionales, con `search_path = ''` y `GRANT EXECUTE` explícito por rol.
- Se corren los advisors de Supabase en cada cambio de esquema.

### 9.3 Reclamar una invitación
Tres funciones SQL:
- **`crear_invitacion(conductor_id)`:** `SECURITY INVOKER`, solo admin. Borra las invitaciones sin usar de ese conductor, genera un token de 32 bytes aleatorios (base64url, sin padding), guarda solo su SHA-256 y devuelve el token una única vez.
- **`ver_invitacion(token)`:** `SECURITY DEFINER`, para `anon` y `authenticated`. Devuelve nombre, foto y localidad del conductor si la invitación es válida. Se usa para la vista previa "¿Sos {nombre}?".
- **`reclamar_invitacion(token)`:** `SECURITY DEFINER`, solo `authenticated`. En una sola transacción:
  1. Si el usuario tiene 10 o más intentos fallidos en la última hora, rechaza con error.
  2. Busca la invitación por `sha256(token)`, que no esté vencida ni usada, cuyo conductor no tenga `user_id` ni esté suspendido, y siempre que el usuario no tenga ya un conductor.
  3. Si es válida, asigna `user_id = auth.uid()`, marca `consentimiento_at`, `visible = true` y `usado_at`, y devuelve el id del conductor.
  4. Si no lo es, **devuelve null en lugar de lanzar un error**, para que el intento fallido quede registrado (un error desharía el registro).

El token solo viaja en el link.

### 9.4 Flujos
- **A. Invitación:** el admin crea el conductor y genera la invitación, que se comparte por WhatsApp con mensaje armado. El conductor abre `/reclamar/[token]`, ve una vista previa ("¿Sos {nombre}?"), entra con Google, acepta publicar sus datos y llega a `/panel`.
- **B. Autoregistro:** el conductor entra con Google, completa `/registro` y queda `pendiente` con "Tu perfil está en revisión". El admin ve un contador de pendientes y aprueba (`activo`, `visible`) o rechaza.
- **C. Suspensión:** el admin pone `suspendido`. El conductor desaparece del sitio público y RLS le bloquea las escrituras.

## 10. Frontend y animación

### 10.1 Principios
- Mobile first.
- Server Components por defecto. Componentes de cliente solo para lo interactivo: disponibilidad, lista en tiempo real, formularios y grilla de guardias.
- Elementos nativos primero: `<dialog>`, Popover API y formularios HTML. No hay kit de UI pesado. Las piezas complejas, como un bottom sheet arrastrable, se eligen en la etapa `/design`.
- Formularios con `useActionState` y `useOptimistic`.
- Fuentes con `next/font` e imágenes con `next/image`.

### 10.2 Capas de animación

| Capa | Herramienta | Uso |
|---|---|---|
| Navegación | `<ViewTransition>` de React + tipos de transición | Deslizamiento direccional adelante/atrás. Elemento compartido: la foto del conductor de la tarjeta al perfil. |
| Entrada, salida y reordenamiento | `<ViewTransition>` | Altas y bajas en "Disponibles ahora", listas, avisos |
| Gestos y física | Motion con `LazyMotion` + `m` | Arrastre de sheets, swipe, rebote del botón de disponibilidad |
| Scroll | CSS `animation-timeline: view()` | Aparición de secciones al hacer scroll |
| Microinteracciones | CSS | Estado presionado, skeletons, indicadores |

### 10.3 Reglas
- Cada componente define sus animaciones de entrada, salida y cambio de estado, usando tokens de movimiento (duraciones y curvas) definidos en `/design`.
- Solo se animan `transform` y `opacity`. Duraciones de 150 a 300 ms. Ninguna animación bloquea la interacción.
- Se respeta `prefers-reduced-motion`: las animaciones se reducen a fundidos o se apagan.
- Sin soporte de View Transitions, la app funciona igual pero sin transición.
- Antes de implementar se verifica en la documentación de la versión instalada de Next/React el estado de `<ViewTransition>` (estable o experimental) y la configuración que requiere.
- Las animaciones se auditan con las skills `review-animations` e `improve-animations`.

### 10.4 Instalable
`manifest.webmanifest` con íconos, `display: standalone` y colores del tema (definidos en `/design`). Sin service worker en el MVP.

## 11. Manejo de errores
- Las Server Actions devuelven resultados tipados con mensajes en español. Nunca se muestran errores crudos de la base.
- Avisos animados. La UI optimista vuelve atrás sola si la acción falla.
- `error.tsx` y `not-found.tsx` por segmento, más `global-error.tsx`, con acciones de reintentar y volver al inicio.
- Si se cae la conexión de tiempo real, aparece el indicador "reconectando" y la lista se refresca cada 30 s hasta reconectar.
- Estados vacíos diseñados: sin guardia cargada, sin disponibles, sin viajes, sin tarifas.
- Observabilidad: logs de Vercel, Speed Insights y Web Analytics (dentro de los límites gratuitos).

## 12. Seguridad
- **Headers:** CSP, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva y `frame-ancestors 'none'`.
- **CSP (verificado con Next 16.4.6):** la CSP con nonce obliga a renderizar de forma dinámica y es incompatible con PPR/`cacheComponents`. La variante con SRI no cubre los scripts inline que genera Next. La opción compatible con el caché es una CSP estática con `script-src 'self' 'unsafe-inline'`, más `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` y `connect-src` limitado a Supabase. **Decisión del usuario (2026-11-29): CSP estática compatible con el caché.**
- **Datos:** Zod en toda entrada del servidor. RLS en todas las tablas, con tests (sección 13).
- **Archivos:** las fotos se validan por tipo (solo imágenes) y tamaño (máx. 2 MB). El cliente las reduce a unos 512 px en WebP antes de subir.
- **Clave secreta:** la clave secreta de Supabase nunca se usa en runtime. La publishable key es la única expuesta al navegador.
- **Dependencias:** versiones fijas, lockfile commiteado, alertas automáticas (Dependabot) y actualización rápida de parches de Next, React y Supabase.
- **Datos personales:** no se guardan datos de pasajeros. De los conductores solo se publica lo consentido.
- **Firewall:** el firewall de Vercel queda con su configuración por defecto.

## 13. Tests

| Tipo | Herramienta | Cobertura mínima |
|---|---|---|
| Unitarios | Vitest | Turno actual (8.1), vencimiento de disponibilidad, antigüedad de tarifas, normalización de teléfonos, armado de mensajes y links de WhatsApp, generación de slugs |
| Base de datos | pgTAP (`supabase test db`) | Un anónimo no ve pendientes, suspendidos ni ocultos. Un conductor no edita a otro ni modifica columnas protegidas. Invitación de un solo uso, vencida y con límite de intentos. Storage solo en la carpeta propia. |
| E2E | Playwright (viewport de celular) + axe | Inicio → perfil → link de WhatsApp correcto. Disponibilidad del conductor visible en la vista pública. Publicar un viaje compartido. Grilla de guardias del admin. Flujo de invitación. |
| Performance | Lighthouse CI (móvil, 4G simulado) | LCP ≤ 2,5 s (objetivo 2 s), INP ≤ 200 ms, CLS ≤ 0,05. JS de primera carga ≤ 150 KB gzip en rutas públicas. Se ajusta una sola vez tras medir el proyecto base y queda fijo en CI. |

Los tests de base de datos y los E2E corren contra el **proyecto de desarrollo en la nube**, nunca contra producción. Los tests pgTAP vacían tablas dentro de una transacción que se revierte al final. Como `supabase test db` usa un contenedor Docker y no hay psql instalado, en el plan 2 se define un runner de pgTAP sin Docker.

## 14. Entornos y despliegue
- **Entornos:** desarrollo (proyecto Supabase 1, en la nube: desarrollo local de Next, tests y vistas previas de Vercel, con datos ficticios) y producción (proyecto Supabase 2). No hay Supabase local.
- **Repo:** privado en GitHub. Vercel crea una vista previa por PR y despliega producción desde `main`.
- **GitHub Actions:** typecheck, lint, Vitest, pgTAP, Playwright y Lighthouse CI.
- **Migraciones:** viven en `supabase/migrations`. Se aplican a desarrollo desde CI al pushear a una rama con PR, y a producción al mergear a `main`.
- **Keep-alive:** una tarea diaria de Vercel Schedules hace una consulta mínima a cada proyecto de Supabase para evitar la pausa por 7 días de inactividad.
- **Dominio:** `*.vercel.app` hasta tener nombre.
- **Herramientas necesarias:** Vercel CLI (no instalada aún) y Supabase CLI (devDependency). Docker no.

## 15. Riesgos y supuestos
- **Cuenta adicional de Supabase:** se crea para sortear el límite de 2 proyectos gratuitos. Es una zona gris de los términos del servicio. Alternativa sin riesgo: que la organización sea de otra persona y el usuario participe con rol Developer.
- **Vercel Hobby:** solo admite uso personal no comercial. Si el proyecto pasa a la municipalidad o a ser un negocio, hay que pasar a Pro o migrar.
- **`<ViewTransition>`:** puede seguir siendo experimental en la versión instalada (se verifica antes de implementar).
- **CSP vs caché:** ver sección 12.
- **Conductores sin cuenta de Google:** si aparecen, se agrega login por código de email (Resend como SMTP y Turnstile) sin cambios en el resto.
- **Datos reales:** solo con consentimiento. Los nombres y teléfonos del calendario de Instagram no se cargan hasta tener ese consentimiento o la validación del admin.

## 16. Skills del proyecto
Instaladas en `.claude/skills/` (registradas en `skills-lock.json`):
- `supabase`
- `supabase-postgres-best-practices`
- `vercel-react-view-transitions`
- `review-animations`
- `improve-animations`
- `find-animation-opportunities`
- `animation-vocabulary`
- `playwright-cli`

También se usan las skills globales `frontend-design`, `impeccable`, `vercel-react-best-practices`, `react-doctor`, `modern-web-guidance`, `accessibility`, `web-perf`, `core-web-vitals`, `security-review` y `security-best-practices`.
