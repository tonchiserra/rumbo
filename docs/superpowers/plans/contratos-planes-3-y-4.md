# Contratos compartidos entre los planes 3 y 4

Los planes 3 (login y panel del conductor) y 4 (admin) se escriben en paralelo. Este documento fija lo que **el plan 3 crea y el plan 4 consume**, para que los dos usen los mismos nombres, tipos y rutas. Si al escribir un plan hace falta cambiar algo de acá, no se cambia en silencio: se anota en la sección "Cambios propuestos al contrato" del plan.

Construyen sobre el plan 2 (`2026-11-29-plan-2-sitio-publico.md`): capa de datos (`src/lib/datos/`), `tags.*`, componentes (`src/componentes/`), restricciones globales y "Notas para el plan 3".

## 1. Sesión y autorización (plan 3 crea)

`src/lib/auth/sesion.ts` (`server-only`). Usa `crearClienteServidor()` y `auth.getClaims()`, nunca `getSession()`. El rol se lee de `public.perfiles`, nunca de `user_metadata`.

```ts
export type Rol = 'conductor' | 'admin'
export type Usuario = { id: string; email: string | null; rol: Rol }

/** null si no hay sesión válida. */
export async function usuarioActual(): Promise<Usuario | null>

/** Sin sesión: redirect('/ingresar?volver=<ruta>'). */
export async function requerirUsuario(volver: string): Promise<Usuario>

/** Sin sesión: redirect a /ingresar. Con sesión pero sin rol admin: notFound(). */
export async function requerirAdmin(volver: string): Promise<Usuario>
```

Las páginas protegidas leen cookies: van dentro de `<Suspense>` como en el plan 2. Toda Server Action vuelve a verificar con estas funciones, además de RLS (spec 5).

## 2. Resultado de las Server Actions (plan 3 crea)

`src/lib/acciones/resultado.ts`:

```ts
export type CodigoError = 'no-autenticado' | 'sin-permiso' | 'invalido' | 'no-encontrado' | 'conflicto' | 'limite' | 'interno'

export type ResultadoAccion<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: { code: CodigoError; message: string; campos?: Record<string, string> } }

export function exito<T>(data: T): ResultadoAccion<T>
export function fallo(code: CodigoError, message: string, campos?: Record<string, string>): ResultadoAccion<never>

/** Mensaje en español para el usuario, sin el error crudo (spec 11). 42501 → sin-permiso, 23505 → conflicto, 23514/22023 → invalido, 54000 → limite, resto → interno. */
export function falloDesdePostgres(error: { code?: string; message: string }): ResultadoAccion<never>

/** Zod → fallo('invalido', …, campos) con el primer mensaje de cada campo. */
export function falloDesdeZod(error: import('zod').ZodError): ResultadoAccion<never>
```

Los formularios usan `useActionState` con este tipo. La UI optimista (`useOptimistic`) se revierte sola si `ok` es `false`.

## 3. Validación del conductor (plan 3 crea)

`src/lib/validacion/conductor.ts` (Zod 4). Los teléfonos se normalizan con `normalizarTelefonoAR` (plan 1).

```ts
/** Datos que editan el conductor (plan 3) y el admin al darlo de alta (plan 4). */
export const esquemaDatosConductor: z.ZodType<DatosConductor>
export type DatosConductor = {
  nombre: string
  telefono: string           // ya en E.164
  whatsapp: string | null    // ya en E.164, siempre celular
  bio: string | null
  vehiculoMarca: string | null
  vehiculoModelo: string | null
  vehiculoColor: string | null
  vehiculoLugares: number | null
  servicios: string[]        // slugs del catálogo
}

/** Convierte un FormData del formulario de conductor (incluye "¿Es celular?") en DatosConductor. */
export function leerFormularioConductor(formulario: FormData): ReturnType<typeof esquemaDatosConductor.safeParse>
```

El slug lo genera el servidor (`slugify` + `slugUnico`, plan 1), nunca el usuario.

## 4. Invalidación de caché (plan 3 crea)

`src/lib/acciones/invalidar.ts`. Solo se llama desde Server Actions (usa `updateTag`). Cada función invalida los tags de `tags.*` que correspondan según "Notas para el plan 3" del plan 2:

```ts
export function invalidarPerfil(localidadId: string, conductorId: string): void        // conductor, conductores, guardias
export function invalidarVisibilidad(localidadId: string, conductorId: string): void   // conductor, conductores, guardias, tarifas, viajes, disponibilidades
export function invalidarDisponibilidad(localidadId: string): void
export function invalidarTarifas(localidadId: string): void
export function invalidarViajes(localidadId: string): void
export function invalidarGuardias(localidadId: string): void
export function invalidarLocalidad(): void                                              // localidades, servicios
```

## 5. Rutas y proxy (plan 3 crea)

- `/ingresar` (Google OAuth) y `/auth/callback` (route handler que canjea el código). Después del login: admin → `/admin/conductores`; conductor con perfil → `/panel`; sin perfil → `/registro` (spec 6). `?volver=` solo acepta rutas internas.
- `proxy.ts` solo refresca la sesión. Su `matcher` cubre `/panel/:path*`, `/admin/:path*`, `/ingresar`, `/registro`, `/reclamar/:path*` y `/auth/:path*`. Nunca las páginas públicas.
- `/panel` tiene su propio layout. El plan 4 crea `/admin` con el suyo; los dos reusan `src/componentes/` y agregan los de formulario en `src/componentes/formularios/` (el plan 3 crea `Campo`, `BotonEnviar` y `AvisoResultado`; el plan 4 los reusa).

## 6. Usuarios de prueba para E2E (plan 3 crea)

- Login con contraseña habilitado **solo** en el proyecto de desarrollo (spec 9.1).
- `supabase/seed.sql` crea, además de los datos ficticios, estos usuarios con la contraseña que llega por la variable `E2E_CLAVE` (el script de sembrado la pasa con `set_config`; nunca queda escrita en el repo):
  - `admin@prueba.local`: rol admin, sin conductor.
  - `ana@prueba.local`: dueña de `ana-perez` (activa y visible).
  - `nuevo@prueba.local`: sin conductor (para el autoregistro).
- `e2e/apoyo/sesion.ts`: `iniciarSesion(page: Page, quien: 'admin' | 'ana' | 'nuevo'): Promise<void>`.
- CI agrega el secreto `E2E_CLAVE`.

## 7. Lo que el plan 4 crea y el plan 3 no toca

`/admin/conductores`, `/admin/guardias`, `/admin/tarifas` y sus Server Actions, componentes y tests. El plan 3 no implementa nada del admin, salvo `requerirAdmin()` y la redirección después del login.
