# Plan 1: Fundaciones (implementación)

> **Historical record (executed).** This plan was written and executed with Spanish identifiers. On 2026-11-29 the codebase was translated to English: see `docs/glossary.md` for the current names. The code blocks below show the original Spanish names; the source of truth is the code.

> **Para agentes:** ejecutar tarea por tarea, en orden. Cada tarea termina con un commit y deja el proyecto funcionando. Los pasos usan checkboxes (`- [ ]`) para seguir el avance. Antes de escribir código de Next.js, leer la guía correspondiente en `node_modules/next/dist/docs/` (lo indica `AGENTS.md`). Antes de tocar SQL, cargar las skills `supabase` y `supabase-postgres-best-practices`.

**Objetivo:** dejar listo el esqueleto del proyecto con estas partes, todas testeadas:
- herramientas configuradas;
- base de datos completa con seguridad (RLS) y tests pgTAP;
- datos ficticios;
- lógica de dominio pura;
- clientes de Supabase;
- cabeceras de seguridad.

Sobre esta base se construyen el sitio público (plan 2), el panel del conductor (plan 3) y el admin (plan 4).

**Arquitectura:**
- Next.js 16 (App Router, `cacheComponents`) en TypeScript estricto.
- Supabase local (Docker) con migraciones versionadas en `supabase/migrations`.
- La lógica de negocio que no depende de I/O vive en `src/lib/dominio/` como funciones puras testeadas con Vitest.
- La seguridad de datos vive en Postgres (RLS, triggers y funciones), testeada con pgTAP.

**Stack (versiones verificadas el 2026-11-29):**
- next 16.4.6, react 19.3, typescript **6.0.3** (typescript-eslint todavía no soporta TS 7), eslint 10.16.0, tailwindcss 4.3.
- supabase CLI 3.4.0 (devDependency), @supabase/supabase-js 2.119.2, @supabase/ssr 0.12.7.
- zod 4.6.7, libphonenumber-js 1.13.17.
- vitest 5.1.2, @playwright/test 1.65.1.
- pnpm 11, Node ≥ 22.13.

**Spec:** `docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md`

## Hoja de ruta de planes

| Plan | Contenido | Estado |
|---|---|---|
| **1. Fundaciones** | Este documento | **Completado (2026-11-29)**: 98 tests unitarios, 113 pgTAP, 2 E2E |
| 2. Sitio público | Inicio (guardia ahora + disponibles en tiempo real), guardias, directorio, perfil, viajes, tarifas, base de View Transitions, manifest | **Código completo (2026-11-29)** en `plan-2/sitio-publico`. Faltan la nube y el CI (tareas 2 y 3 del plan 2) |
| — Etapa `/design` | Identidad visual, tokens definitivos, sistema de movimiento | Entre los planes 2 y 3 |
| 3. Login y panel del conductor | Google OAuth, `proxy.ts`, registro, reclamar invitación, panel, foto | Después de `/design` |
| 4. Admin | Conductores, invitaciones, grilla de guardias, destinos y tarifa base | Después del plan 3 |
| 5. Despliegue y calidad | Vercel (`gru1`), Supabase staging/producción, GitHub Actions, Lighthouse CI, keep-alive, CSP definitiva | Al final |

## Restricciones globales

Aplican a todas las tareas:

- **Idioma:** los identificadores de dominio, el texto de la UI y los mensajes de commit van en español rioplatense. Los commits siguen Conventional Commits (`feat:`, `fix:`, `test:`, `chore:`, `docs:`).
- **Versiones fijas:** siempre `pnpm add -E` (versión exacta). TypeScript queda fijo en `6.0.3`.
- **Zona horaria por defecto:** `America/Argentina/Buenos_Aires`. Turno día desde `06:00` y turno noche desde `22:00` (configurable por localidad).
- **Teléfonos:** siempre en E.164 (`+549…` para celulares argentinos).
- **Tablas:** toda tabla en `public` lleva RLS habilitado, `GRANT` explícitos (las tablas nuevas no se exponen solas) y tests pgTAP.
- **Clave secreta de Supabase:** nunca se usa en el código de la app.
- **Funciones `SECURITY DEFINER`:** siempre con `set search_path = ''` y `GRANT EXECUTE` explícito.
- **Lecturas anónimas de `conductores`:** listan columnas, nunca `select *` (el rol `anon` tiene SELECT por columna).
- **Datos de desarrollo:** solo ficticios. Nunca cargar los nombres ni teléfonos reales del calendario de Instagram.
- **Estilos:** los tokens visuales son **provisorios** hasta la etapa `/design`. No invertir en estilo definitivo.
- **Animaciones:** solo `transform` y `opacity`. Se respeta `prefers-reduced-motion`.

## Estructura de archivos al terminar este plan

```
AGENTS.md                         (generado por create-next-app; reglas para agentes)
CLAUDE.md                         (importa AGENTS.md + reglas del proyecto)
package.json / pnpm-lock.yaml / pnpm-workspace.yaml
next.config.ts                    (cacheComponents + cabeceras de seguridad)
tsconfig.json / eslint.config.mjs / vitest.config.mts / playwright.config.ts
.env.example
scripts/supabase-env-local.mjs    (genera .env.local desde `supabase status`)
supabase/
  config.jsonc
  seed.sql                        (datos ficticios)
  migrations/<ts>_esquema_base.sql
  migrations/<ts>_seguridad.sql
  migrations/<ts>_funciones_rpc.sql
  migrations/<ts>_storage_fotos.sql
  tests/01_esquema_test.sql
  tests/02_rls_test.sql
  tests/03_invitaciones_test.sql
  tests/04_turnos_publicos_test.sql
  tests/05_storage_test.sql
src/
  app/layout.tsx, app/page.tsx, app/globals.css
  lib/config/app.ts               (nombre provisorio de la app)
  lib/config/seguridad.ts (+test) (CSP y cabeceras)
  lib/env.ts (+test)              (validación de variables públicas)
  lib/dominio/zona-horaria.ts (+test)
  lib/dominio/turnos.ts (+test)
  lib/dominio/disponibilidad.ts (+test)
  lib/dominio/tarifas.ts (+test)
  lib/dominio/formato.ts (+test)
  lib/dominio/telefono.ts (+test)
  lib/dominio/contacto.ts (+test)
  lib/dominio/slug.ts (+test)
  lib/supabase/database.types.ts  (generado)
  lib/supabase/publico.ts         (cliente sin cookies, cacheable)
  lib/supabase/servidor.ts        (cliente con sesión)
  lib/supabase/navegador.ts       (cliente del navegador)
e2e/smoke.spec.ts
```

---

### Tarea 1: Proyecto Next.js base y herramientas

**Archivos:**
- Crear (scaffold): `package.json`, `pnpm-workspace.yaml`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `AGENTS.md`, `src/app/*`
- Crear: `CLAUDE.md`, `src/lib/config/app.ts`
- Modificar: `.gitignore`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `tsconfig.json`, `eslint.config.mjs`

**Interfaces:**
- Produce: `NOMBRE_APP: string` y `ZONA_HORARIA_POR_DEFECTO: string` en `@/lib/config/app`, y los scripts de `package.json` usados en el resto del plan: `dev`, `build`, `start`, `lint`, `typecheck`.

- [ ] **Paso 1: Generar el proyecto en una carpeta temporal**

La raíz ya tiene archivos (`docs/`, `.claude/`, `skills-lock.json`, `.gitignore`), así que create-next-app no puede correr en `.`. Se genera en `scaffold-tmp/` y después se mueve. El nombre no puede empezar con punto por las reglas de npm.

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm dlx create-next-app@16.4.6 scaffold-tmp --ts --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --use-pnpm --yes --agents-md --no-agent-feedback
```

Esperado: termina con "Success! Created scaffold-tmp". Genera `next.config.ts` con `cacheComponents: true`, `partialPrefetching: true` y la regla de Turbopack para Tailwind.

- [ ] **Paso 2: Mover el scaffold a la raíz**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
rsync -a --exclude '.git' --exclude 'node_modules' --exclude '.gitignore' --exclude 'README.md' scaffold-tmp/ ./
rm -rf scaffold-tmp
pnpm pkg set name=transporte
rm -f public/*.svg
```

- [ ] **Paso 3: Completar `.gitignore`**

Agregar al final de `/Users/tonchi/Desktop/Projects/transporte/.gitignore`:

```gitignore

# Next.js / TypeScript
next-env.d.ts
*.tsbuildinfo
```

- [ ] **Paso 4: Fijar versiones**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm install
pnpm add -D -E typescript@6.0.3 eslint@10.16.0 @types/node@22
pnpm pkg set engines.node=">=22.13"
pnpm pkg set scripts.lint="eslint"
pnpm pkg set scripts.typecheck="next typegen && tsc --noEmit"
```

Esperado: puede haber advertencias de peer dependencies de `eslint-plugin-react`, `eslint-plugin-import` y `eslint-plugin-jsx-a11y` con ESLint 10. Son conocidas y no bloquean.

- [ ] **Paso 5: Endurecer `tsconfig.json`**

En `tsconfig.json`, dentro de `"compilerOptions"`, agregar (sin tocar lo demás):

```json
"noUncheckedIndexedAccess": true,
"noFallthroughCasesInSwitch": true,
```

- [ ] **Paso 6: Ignorar el archivo de tipos generado en ESLint**

En `eslint.config.mjs`, reemplazar la llamada `globalIgnores([...])` por:

```js
globalIgnores([
  ".next/**",
  "out/**",
  "build/**",
  "next-env.d.ts",
  "src/lib/supabase/database.types.ts",
  "playwright-report/**",
  "test-results/**",
]),
```

- [ ] **Paso 7: Crear la configuración de la app**

Crear `src/lib/config/app.ts`:

```ts
/** Nombre provisorio hasta definir la marca. Cambiarlo acá lo cambia en toda la app. */
export const NOMBRE_APP = 'transporte'

export const ZONA_HORARIA_POR_DEFECTO = 'America/Argentina/Buenos_Aires'
```

- [ ] **Paso 8: Reemplazar layout, portada y estilos globales**

Reemplazar `src/app/layout.tsx` completo (se quitan las fuentes del scaffold; la tipografía se define en `/design`):

```tsx
import type { Metadata, Viewport } from 'next'
import { NOMBRE_APP } from '@/lib/config/app'
import './globals.css'

export const metadata: Metadata = {
  title: NOMBRE_APP,
  description: 'Remises, guardias y viajes compartidos de tu pueblo.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  )
}
```

Reemplazar `src/app/page.tsx` completo (provisorio; el plan 2 lo convierte en redirección a `/totoras`):

```tsx
import { NOMBRE_APP } from '@/lib/config/app'

export default function Portada() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-2 p-6">
      <h1 className="text-2xl font-semibold">{NOMBRE_APP}</h1>
      <p>En construcción.</p>
    </main>
  )
}
```

Reemplazar `src/app/globals.css` completo:

```css
@import "tailwindcss";

/*
 * Tokens de diseño PROVISORIOS.
 * Se reemplazan en la etapa /design. No agregar estilos definitivos acá.
 */
@theme {
  --color-fondo: #ffffff;
  --color-texto: #111111;
  --color-acento: #2563eb;
}

:root {
  /* Tokens de movimiento (provisorios): duraciones de 150 a 300 ms. */
  --duracion-rapida: 150ms;
  --duracion-media: 220ms;
  --duracion-lenta: 300ms;
  --curva-salida: cubic-bezier(0.2, 0, 0, 1);
  --curva-entrada: cubic-bezier(0.4, 0, 1, 1);
}

body {
  background: var(--color-fondo);
  color: var(--color-texto);
}

/* Accesibilidad: si el usuario pide menos movimiento, se apagan animaciones y transiciones. */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }

  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

- [ ] **Paso 9: Crear `CLAUDE.md`**

Crear `CLAUDE.md`:

```markdown
@AGENTS.md

# transporte

App web mobile first de remises para pueblos (empieza en Totoras, Santa Fe). Proyecto personal.

- Spec: `docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md`
- Planes: `docs/superpowers/plans/`

## Comandos

- `pnpm dev`: servidor de desarrollo. Antes, `pnpm db:start` y `pnpm env:local`.
- `pnpm test`: tests unitarios (Vitest).
- `pnpm typecheck` y `pnpm lint`.
- `pnpm db:start`, `pnpm db:stop`, `pnpm db:reset`: Supabase local (Docker).
- `pnpm db:test`: tests pgTAP.
- `pnpm db:types`: regenera los tipos de la base.
- `pnpm db:advisors`: advisors de seguridad.
- `pnpm test:e2e`: Playwright.

## Reglas

- UI, identificadores de dominio y commits en español rioplatense.
- TypeScript fijo en 6.0.3 (typescript-eslint no soporta TS 7).
- Nunca usar la clave secreta de Supabase en el código de la app.
- Toda tabla nueva: RLS + GRANT explícitos + tests pgTAP.
- Funciones SECURITY DEFINER: `set search_path = ''` y GRANT EXECUTE explícito.
- Lecturas anónimas de `conductores`: listar columnas, nunca `select *`.
- Solo datos ficticios en desarrollo.
- Tokens visuales provisorios hasta la etapa /design.
```

- [ ] **Paso 10: Verificar lint, tipos y build**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm build
```

Esperado: los tres terminan sin errores. El build lista la ruta `/`.

- [ ] **Paso 11: Commit**

```bash
git add -A
git commit -m "chore: crear proyecto Next.js 16 con TypeScript estricto y Tailwind

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Preparación para la ejecución en paralelo (hecha el 2026-11-29)

Para que las tareas 2 a 13 puedan correr en paralelo sin chocar en `package.json` y `pnpm-lock.yaml`, ya están instaladas **todas** las dependencias del plan con versión exacta, y definidos **todos** los scripts (`test`, `test:watch`, `test:e2e`, `db:*`, `env:local`). Chromium de Playwright también está instalado.

**Consecuencia para quien ejecute una tarea:**
- Saltear los pasos de `pnpm add …` y `pnpm pkg set scripts…`.
- No modificar `package.json` ni `pnpm-lock.yaml`. Si hiciera falta, reportarlo en lugar de cambiarlo.
- En un worktree nuevo, correr primero `pnpm install --frozen-lockfile`.
- Nota de pnpm 11: `pnpm add -E` no fija la versión de un paquete que ya estaba con rango (deja `^`). Para fijarlo, usar `pnpm pkg set`. En los nombres con `:` o `@`, usar la notación con corchetes: `'scripts["test:e2e"]=…'`.
- Nota de la tarea 6: `db:start` corre `supabase start --exclude studio,logflare,vector,imgproxy,edge-runtime,mailpit,supavisor` para ahorrar disco y memoria. Quedan Postgres, Auth, Storage, Realtime, PostgREST, postgres-meta y Kong, que es lo que usa este plan. Si hace falta Studio, correr `pnpm exec supabase start` sin el `--exclude`.

---

### Tarea 2: Dominio de zona horaria y turnos de guardia

**Archivos:**
- Crear: `vitest.config.mts`
- Crear: `src/lib/dominio/zona-horaria.ts`, `src/lib/dominio/zona-horaria.test.ts`
- Crear: `src/lib/dominio/turnos.ts`, `src/lib/dominio/turnos.test.ts`

**Interfaces:**
- Produce (`@/lib/dominio/zona-horaria`):
  - `partesLocales(instante: Date, zona: string): PartesLocales`
  - `aFechaIso(f: FechaLocal): string`
  - `desdeFechaIso(fechaIso: string): FechaLocal`
  - `sumarDias(fechaIso: string, dias: number): string`
  - `offsetMinutos(instante: Date, zona: string): number`
  - `instanteDesdeLocal(fechaIso: string, minutosDelDia: number, zona: string): Date`
- Produce (`@/lib/dominio/turnos`):
  - Tipos `Franja = 'dia' | 'noche'`, `Turno = { fecha: string; franja: Franja }` y `ConfigTurnos = { zonaHoraria: string; inicioTurnoDia: string; inicioTurnoNoche: string }`
  - `minutosDesdeHora(hora: string): number`
  - `turnoActual(ahora: Date, config: ConfigTurnos): Turno`
  - `rangoTurno(turno: Turno, config: ConfigTurnos): { inicio: Date; fin: Date }`
  - `siguienteTurno(turno: Turno): Turno`
  - `proximoCambioDeTurno(ahora: Date, config: ConfigTurnos): Date`

- [ ] **Paso 1: Instalar y configurar Vitest**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm add -D -E vitest@5.1.2
pnpm pkg set scripts.test="vitest run"
pnpm pkg set scripts.test:watch="vitest"
```

Crear `vitest.config.mts`:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // UTC a propósito: si algún código usa la hora local de la máquina sin querer, los tests lo detectan.
    env: { TZ: 'UTC' },
  },
})
```

- [ ] **Paso 2: Escribir los tests de zona horaria**

Crear `src/lib/dominio/zona-horaria.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import {
  aFechaIso,
  desdeFechaIso,
  instanteDesdeLocal,
  offsetMinutos,
  partesLocales,
  sumarDias,
} from './zona-horaria'

const AR = 'America/Argentina/Buenos_Aires'

describe('partesLocales', () => {
  it('convierte un instante UTC a la hora de Argentina', () => {
    expect(partesLocales(new Date('2026-11-29T02:30:00Z'), AR)).toEqual({
      anio: 2026,
      mes: 11,
      dia: 28,
      hora: 23,
      minuto: 30,
    })
  })

  it('usa 0 y no 24 para la medianoche', () => {
    expect(partesLocales(new Date('2026-11-30T03:00:00Z'), AR)).toEqual({
      anio: 2026,
      mes: 11,
      dia: 30,
      hora: 0,
      minuto: 0,
    })
  })
})

describe('offsetMinutos', () => {
  it('Argentina está en UTC-3', () => {
    expect(offsetMinutos(new Date('2026-11-29T12:00:00Z'), AR)).toBe(-180)
  })

  it('UTC devuelve 0', () => {
    expect(offsetMinutos(new Date('2026-11-29T12:00:00Z'), 'UTC')).toBe(0)
  })
})

describe('fechas ISO', () => {
  it('formatea con ceros a la izquierda', () => {
    expect(aFechaIso({ anio: 2026, mes: 3, dia: 5 })).toBe('2026-03-05')
  })

  it('parsea una fecha ISO', () => {
    expect(desdeFechaIso('2026-03-05')).toEqual({ anio: 2026, mes: 3, dia: 5 })
  })

  it('rechaza formatos inválidos', () => {
    expect(() => desdeFechaIso('29/11/2026')).toThrow('Fecha inválida')
  })

  it.each([
    ['2026-11-30', 1, '2026-12-01'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-03-01', -1, '2026-02-28'],
  ] as const)('sumarDias(%s, %i) = %s', (fecha, dias, esperado) => {
    expect(sumarDias(fecha, dias)).toBe(esperado)
  })
})

describe('instanteDesdeLocal', () => {
  it('las 22:00 en Argentina son la 01:00 UTC del día siguiente', () => {
    expect(instanteDesdeLocal('2026-11-29', 22 * 60, AR).toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('las 06:00 en Argentina son las 09:00 UTC', () => {
    expect(instanteDesdeLocal('2026-11-29', 6 * 60, AR).toISOString()).toBe('2026-11-29T09:00:00.000Z')
  })

  it('funciona en zonas con horario de verano', () => {
    // Madrid en julio está en UTC+2.
    expect(instanteDesdeLocal('2026-07-01', 12 * 60, 'Europe/Madrid').toISOString()).toBe('2026-07-01T10:00:00.000Z')
  })
})
```

- [ ] **Paso 3: Correr los tests y confirmar que fallan**

Run: `pnpm test src/lib/dominio/zona-horaria.test.ts`
Esperado: FAIL, "Failed to resolve import './zona-horaria'".

- [ ] **Paso 4: Implementar la zona horaria**

Crear `src/lib/dominio/zona-horaria.ts`:

```ts
export type FechaLocal = { anio: number; mes: number; dia: number }
export type PartesLocales = FechaLocal & { hora: number; minuto: number }

const formateadores = new Map<string, Intl.DateTimeFormat>()

function formateadorPartes(zona: string): Intl.DateTimeFormat {
  let formateador = formateadores.get(zona)
  if (!formateador) {
    formateador = new Intl.DateTimeFormat('en-CA', {
      timeZone: zona,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    formateadores.set(zona, formateador)
  }
  return formateador
}

/** Fecha y hora "de reloj" de un instante en una zona horaria. */
export function partesLocales(instante: Date, zona: string): PartesLocales {
  const partes = formateadorPartes(zona).formatToParts(instante)
  const valor = (tipo: Intl.DateTimeFormatPartTypes): number => {
    const parte = partes.find((p) => p.type === tipo)
    if (!parte) throw new Error(`Falta la parte "${tipo}" al formatear la fecha`)
    return Number(parte.value)
  }
  return {
    anio: valor('year'),
    mes: valor('month'),
    dia: valor('day'),
    hora: valor('hour'),
    minuto: valor('minute'),
  }
}

export function aFechaIso({ anio, mes, dia }: FechaLocal): string {
  return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

export function desdeFechaIso(fechaIso: string): FechaLocal {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaIso)
  if (!coincidencia) throw new Error(`Fecha inválida: ${fechaIso}`)
  return { anio: Number(coincidencia[1]), mes: Number(coincidencia[2]), dia: Number(coincidencia[3]) }
}

export function sumarDias(fechaIso: string, dias: number): string {
  const { anio, mes, dia } = desdeFechaIso(fechaIso)
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + dias))
  return aFechaIso({ anio: fecha.getUTCFullYear(), mes: fecha.getUTCMonth() + 1, dia: fecha.getUTCDate() })
}

/** Diferencia en minutos entre la zona y UTC en ese instante (Argentina: -180). */
export function offsetMinutos(instante: Date, zona: string): number {
  const nombre = new Intl.DateTimeFormat('en-US', { timeZone: zona, timeZoneName: 'longOffset' })
    .formatToParts(instante)
    .find((p) => p.type === 'timeZoneName')?.value
  if (!nombre || nombre === 'GMT') return 0
  const coincidencia = /^GMT([+-])(\d{2}):(\d{2})$/.exec(nombre)
  if (!coincidencia) throw new Error(`Offset no reconocido: ${nombre}`)
  const signo = coincidencia[1] === '-' ? -1 : 1
  return signo * (Number(coincidencia[2]) * 60 + Number(coincidencia[3]))
}

/** Instante UTC que corresponde a una fecha y una hora "de reloj" (en minutos desde las 00:00) en una zona. */
export function instanteDesdeLocal(fechaIso: string, minutosDelDia: number, zona: string): Date {
  const { anio, mes, dia } = desdeFechaIso(fechaIso)
  const comoSiFueraUtc = Date.UTC(anio, mes - 1, dia, 0, minutosDelDia)
  const aproximado = comoSiFueraUtc - offsetMinutos(new Date(comoSiFueraUtc), zona) * 60_000
  // Segunda pasada: corrige si el offset cambia entre la aproximación y el resultado (horario de verano).
  const corregido = comoSiFueraUtc - offsetMinutos(new Date(aproximado), zona) * 60_000
  return new Date(corregido)
}
```

- [ ] **Paso 5: Correr los tests de zona horaria**

Run: `pnpm test src/lib/dominio/zona-horaria.test.ts`
Esperado: PASS (14 tests).

- [ ] **Paso 6: Escribir los tests de turnos**

Crear `src/lib/dominio/turnos.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import {
  minutosDesdeHora,
  proximoCambioDeTurno,
  rangoTurno,
  siguienteTurno,
  turnoActual,
  type ConfigTurnos,
} from './turnos'

const TOTORAS: ConfigTurnos = {
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  inicioTurnoDia: '06:00',
  inicioTurnoNoche: '22:00',
}

describe('turnoActual', () => {
  it.each([
    ['2026-11-29T08:59:00Z', '05:59: noche del día anterior', { fecha: '2026-11-28', franja: 'noche' }],
    ['2026-11-29T09:00:00Z', '06:00: empieza el día', { fecha: '2026-11-29', franja: 'dia' }],
    ['2026-11-30T00:59:00Z', '21:59: sigue el día', { fecha: '2026-11-29', franja: 'dia' }],
    ['2026-11-30T01:00:00Z', '22:00: empieza la noche', { fecha: '2026-11-29', franja: 'noche' }],
    ['2026-11-30T02:59:00Z', '23:59: noche', { fecha: '2026-11-29', franja: 'noche' }],
    ['2026-11-30T03:00:00Z', '00:00: noche del día anterior', { fecha: '2026-11-29', franja: 'noche' }],
    ['2026-12-01T03:30:00Z', 'cambio de mes', { fecha: '2026-11-30', franja: 'noche' }],
    ['2027-01-01T05:00:00Z', 'cambio de año', { fecha: '2026-12-31', franja: 'noche' }],
  ] as const)('%s (%s)', (instante, _descripcion, esperado) => {
    expect(turnoActual(new Date(instante), TOTORAS)).toEqual(esperado)
  })

  it('acepta horas con segundos (formato de Postgres)', () => {
    const conSegundos = { ...TOTORAS, inicioTurnoDia: '06:00:00', inicioTurnoNoche: '22:00:00' }
    expect(turnoActual(new Date('2026-11-29T09:00:00Z'), conSegundos)).toEqual({ fecha: '2026-11-29', franja: 'dia' })
  })

  it('respeta franjas configuradas por localidad', () => {
    const otraLocalidad = { ...TOTORAS, inicioTurnoDia: '07:00', inicioTurnoNoche: '21:00' }
    expect(turnoActual(new Date('2026-11-29T09:30:00Z'), otraLocalidad)).toEqual({ fecha: '2026-11-28', franja: 'noche' })
    expect(turnoActual(new Date('2026-11-29T10:00:00Z'), otraLocalidad)).toEqual({ fecha: '2026-11-29', franja: 'dia' })
  })
})

describe('rangoTurno', () => {
  it('el turno día va de 06:00 a 22:00 de la misma fecha', () => {
    const rango = rangoTurno({ fecha: '2026-11-29', franja: 'dia' }, TOTORAS)
    expect(rango.inicio.toISOString()).toBe('2026-11-29T09:00:00.000Z')
    expect(rango.fin.toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('el turno noche va de 22:00 a las 06:00 del día siguiente', () => {
    const rango = rangoTurno({ fecha: '2026-11-29', franja: 'noche' }, TOTORAS)
    expect(rango.inicio.toISOString()).toBe('2026-11-30T01:00:00.000Z')
    expect(rango.fin.toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })
})

describe('siguienteTurno', () => {
  it('después del día viene la noche de la misma fecha', () => {
    expect(siguienteTurno({ fecha: '2026-11-29', franja: 'dia' })).toEqual({ fecha: '2026-11-29', franja: 'noche' })
  })

  it('después de la noche viene el día siguiente', () => {
    expect(siguienteTurno({ fecha: '2026-11-30', franja: 'noche' })).toEqual({ fecha: '2026-12-01', franja: 'dia' })
  })
})

describe('proximoCambioDeTurno', () => {
  it('al mediodía, el próximo cambio es a las 22:00', () => {
    expect(proximoCambioDeTurno(new Date('2026-11-29T15:00:00Z'), TOTORAS).toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('a las 23:00, el próximo cambio es a las 06:00', () => {
    expect(proximoCambioDeTurno(new Date('2026-11-30T02:00:00Z'), TOTORAS).toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })
})

describe('minutosDesdeHora', () => {
  it('convierte HH:MM a minutos', () => {
    expect(minutosDesdeHora('22:30')).toBe(22 * 60 + 30)
  })

  it.each(['24:00', '6:00', 'abc', '12:60'])('rechaza "%s"', (hora) => {
    expect(() => minutosDesdeHora(hora)).toThrow('Hora inválida')
  })
})
```

- [ ] **Paso 7: Correr los tests y confirmar que fallan**

Run: `pnpm test src/lib/dominio/turnos.test.ts`
Esperado: FAIL, "Failed to resolve import './turnos'".

- [ ] **Paso 8: Implementar los turnos**

Crear `src/lib/dominio/turnos.ts`:

```ts
import { aFechaIso, instanteDesdeLocal, partesLocales, sumarDias } from './zona-horaria'

export type Franja = 'dia' | 'noche'
export type Turno = { fecha: string; franja: Franja }
export type ConfigTurnos = {
  zonaHoraria: string
  /** 'HH:MM' o 'HH:MM:SS' (Postgres devuelve `time` con segundos). */
  inicioTurnoDia: string
  inicioTurnoNoche: string
}

export function minutosDesdeHora(hora: string): number {
  const coincidencia = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(hora)
  if (!coincidencia) throw new Error(`Hora inválida: ${hora}`)
  const horas = Number(coincidencia[1])
  const minutos = Number(coincidencia[2])
  if (horas > 23 || minutos > 59) throw new Error(`Hora inválida: ${hora}`)
  return horas * 60 + minutos
}

/**
 * Turno de guardia vigente en un instante (spec 8.1):
 * - antes del inicio del día, es la noche de la fecha anterior;
 * - entre el inicio del día y el de la noche, es el día;
 * - desde el inicio de la noche, es la noche de hoy.
 */
export function turnoActual(ahora: Date, config: ConfigTurnos): Turno {
  const local = partesLocales(ahora, config.zonaHoraria)
  const minutos = local.hora * 60 + local.minuto
  const hoy = aFechaIso(local)
  if (minutos < minutosDesdeHora(config.inicioTurnoDia)) {
    return { fecha: sumarDias(hoy, -1), franja: 'noche' }
  }
  if (minutos < minutosDesdeHora(config.inicioTurnoNoche)) {
    return { fecha: hoy, franja: 'dia' }
  }
  return { fecha: hoy, franja: 'noche' }
}

export function rangoTurno(turno: Turno, config: ConfigTurnos): { inicio: Date; fin: Date } {
  const inicioDia = minutosDesdeHora(config.inicioTurnoDia)
  const inicioNoche = minutosDesdeHora(config.inicioTurnoNoche)
  if (turno.franja === 'dia') {
    return {
      inicio: instanteDesdeLocal(turno.fecha, inicioDia, config.zonaHoraria),
      fin: instanteDesdeLocal(turno.fecha, inicioNoche, config.zonaHoraria),
    }
  }
  return {
    inicio: instanteDesdeLocal(turno.fecha, inicioNoche, config.zonaHoraria),
    fin: instanteDesdeLocal(sumarDias(turno.fecha, 1), inicioDia, config.zonaHoraria),
  }
}

export function siguienteTurno(turno: Turno): Turno {
  return turno.franja === 'dia'
    ? { fecha: turno.fecha, franja: 'noche' }
    : { fecha: sumarDias(turno.fecha, 1), franja: 'dia' }
}

export function proximoCambioDeTurno(ahora: Date, config: ConfigTurnos): Date {
  return rangoTurno(turnoActual(ahora, config), config).fin
}
```

- [ ] **Paso 9: Correr todos los tests**

Run: `pnpm test`
Esperado: PASS (zona-horaria 14, turnos 21).

- [ ] **Paso 10: Commit**

```bash
git add vitest.config.mts package.json pnpm-lock.yaml src/lib/dominio
git commit -m "feat: calcular el turno de guardia vigente con zona horaria

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 3: Dominio de disponibilidad

**Archivos:**
- Crear: `src/lib/dominio/disponibilidad.ts`, `src/lib/dominio/disponibilidad.test.ts`

**Interfaces:**
- Consume: `proximoCambioDeTurno` y `ConfigTurnos` de `@/lib/dominio/turnos`.
- Produce (`@/lib/dominio/disponibilidad`):
  - `OPCIONES_DISPONIBILIDAD: readonly ['1h', '2h', '4h', 'hasta-cambio']`
  - `type OpcionDisponibilidad`
  - `MAXIMO_DISPONIBILIDAD_MS: number`
  - `calcularDisponibleHasta(opcion: OpcionDisponibilidad, ahora: Date, config: ConfigTurnos): Date`
  - `estaDisponible(hasta: Date | string | null, ahora: Date): boolean`

- [ ] **Paso 1: Escribir los tests**

Crear `src/lib/dominio/disponibilidad.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { calcularDisponibleHasta, estaDisponible } from './disponibilidad'
import type { ConfigTurnos } from './turnos'

const TOTORAS: ConfigTurnos = {
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  inicioTurnoDia: '06:00',
  inicioTurnoNoche: '22:00',
}

describe('calcularDisponibleHasta', () => {
  const mediodia = new Date('2026-11-29T15:00:00Z') // 12:00 en Argentina

  it.each([
    ['1h', '2026-11-29T16:00:00.000Z'],
    ['2h', '2026-11-29T17:00:00.000Z'],
    ['4h', '2026-11-29T19:00:00.000Z'],
    ['hasta-cambio', '2026-11-30T01:00:00.000Z'],
  ] as const)('%s desde el mediodía', (opcion, esperado) => {
    expect(calcularDisponibleHasta(opcion, mediodia, TOTORAS).toISOString()).toBe(esperado)
  })

  it('de noche, "hasta el cambio" termina a las 06:00', () => {
    const lasOnce = new Date('2026-11-30T02:00:00Z') // 23:00 en Argentina
    expect(calcularDisponibleHasta('hasta-cambio', lasOnce, TOTORAS).toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })

  it('nunca supera las 12 horas', () => {
    const franjaLarga = { ...TOTORAS, inicioTurnoNoche: '23:30' }
    const lasSeis = new Date('2026-11-29T09:00:00Z') // 06:00; el cambio sería en 17,5 h
    expect(calcularDisponibleHasta('hasta-cambio', lasSeis, franjaLarga).toISOString()).toBe('2026-11-29T21:00:00.000Z')
  })
})

describe('estaDisponible', () => {
  const ahora = new Date('2026-11-29T15:00:00Z')

  it('sin fecha no está disponible', () => {
    expect(estaDisponible(null, ahora)).toBe(false)
  })

  it('con fecha futura está disponible', () => {
    expect(estaDisponible(new Date('2026-11-29T15:00:01Z'), ahora)).toBe(true)
  })

  it('si vence justo ahora ya no está disponible', () => {
    expect(estaDisponible(new Date('2026-11-29T15:00:00Z'), ahora)).toBe(false)
  })

  it('acepta los strings ISO que devuelve Postgres', () => {
    expect(estaDisponible('2026-11-29T18:00:00+00:00', ahora)).toBe(true)
  })

  it('un string inválido no está disponible', () => {
    expect(estaDisponible('no-es-una-fecha', ahora)).toBe(false)
  })
})
```

- [ ] **Paso 2: Correr los tests y confirmar que fallan**

Run: `pnpm test src/lib/dominio/disponibilidad.test.ts`
Esperado: FAIL, "Failed to resolve import './disponibilidad'".

- [ ] **Paso 3: Implementar**

Crear `src/lib/dominio/disponibilidad.ts`:

```ts
import { proximoCambioDeTurno, type ConfigTurnos } from './turnos'

export const OPCIONES_DISPONIBILIDAD = ['1h', '2h', '4h', 'hasta-cambio'] as const
export type OpcionDisponibilidad = (typeof OPCIONES_DISPONIBILIDAD)[number]

export const MAXIMO_DISPONIBILIDAD_MS = 12 * 60 * 60 * 1000
const HORA_MS = 60 * 60 * 1000

/** Hasta cuándo queda disponible un conductor según la opción elegida (spec 8.2). Máximo 12 h. */
export function calcularDisponibleHasta(opcion: OpcionDisponibilidad, ahora: Date, config: ConfigTurnos): Date {
  const inicio = ahora.getTime()
  let hasta: number
  switch (opcion) {
    case '1h':
      hasta = inicio + HORA_MS
      break
    case '2h':
      hasta = inicio + 2 * HORA_MS
      break
    case '4h':
      hasta = inicio + 4 * HORA_MS
      break
    case 'hasta-cambio':
      hasta = proximoCambioDeTurno(ahora, config).getTime()
      break
  }
  return new Date(Math.min(hasta, inicio + MAXIMO_DISPONIBILIDAD_MS))
}

export function estaDisponible(hasta: Date | string | null, ahora: Date): boolean {
  if (hasta === null) return false
  const instante = typeof hasta === 'string' ? Date.parse(hasta) : hasta.getTime()
  return Number.isFinite(instante) && instante > ahora.getTime()
}
```

- [ ] **Paso 4: Correr los tests**

Run: `pnpm test src/lib/dominio/disponibilidad.test.ts`
Esperado: PASS (11 tests).

- [ ] **Paso 5: Commit**

```bash
git add src/lib/dominio/disponibilidad.ts src/lib/dominio/disponibilidad.test.ts
git commit -m "feat: calcular hasta cuándo está disponible un conductor

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 4: Dominio de tarifas y formatos

**Archivos:**
- Crear: `src/lib/dominio/tarifas.ts`, `src/lib/dominio/tarifas.test.ts`
- Crear: `src/lib/dominio/formato.ts`, `src/lib/dominio/formato.test.ts`

**Interfaces:**
- Produce (`@/lib/dominio/tarifas`):
  - `DIAS_TARIFA_DESACTUALIZADA = 60`
  - `antiguedadTarifa(actualizadoAt: Date | string, ahora: Date): { dias: number; desactualizada: boolean }`
  - Tipos `Tarifa = { destinoId: string; conductorId: string | null; precio: number; actualizadoAt: string }` y `TarifaParaDestino = { destinoId: string; tarifa: Tarifa | null; esReferencia: boolean }`
  - `resolverTarifas(destinoIds: readonly string[], propias: readonly Tarifa[], base: readonly Tarifa[]): TarifaParaDestino[]`
- Produce (`@/lib/dominio/formato`):
  - `formatearPrecio(pesos: number): string`
  - `fechaLarga(instante: Date, zona: string): string`
  - `horaCorta(instante: Date, zona: string): string`

- [ ] **Paso 1: Escribir los tests de tarifas**

Crear `src/lib/dominio/tarifas.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { antiguedadTarifa, resolverTarifas, type Tarifa } from './tarifas'

describe('antiguedadTarifa', () => {
  const ahora = new Date('2026-11-29T12:00:00Z')

  it('una tarifa actualizada hoy tiene 0 días', () => {
    expect(antiguedadTarifa('2026-11-29T08:00:00Z', ahora)).toEqual({ dias: 0, desactualizada: false })
  })

  it('con 60 días todavía no está desactualizada', () => {
    expect(antiguedadTarifa('2026-09-30T12:00:00Z', ahora)).toEqual({ dias: 60, desactualizada: false })
  })

  it('con 61 días está desactualizada', () => {
    expect(antiguedadTarifa('2026-09-29T12:00:00Z', ahora)).toEqual({ dias: 61, desactualizada: true })
  })

  it('una fecha futura cuenta como 0 días', () => {
    expect(antiguedadTarifa('2026-12-01T12:00:00Z', ahora)).toEqual({ dias: 0, desactualizada: false })
  })

  it('rechaza fechas inválidas', () => {
    expect(() => antiguedadTarifa('ayer', ahora)).toThrow('Fecha de actualización inválida')
  })
})

describe('resolverTarifas', () => {
  const base: Tarifa[] = [
    { destinoId: 'rosario', conductorId: null, precio: 45000, actualizadoAt: '2026-11-01T00:00:00Z' },
    { destinoId: 'aeropuerto', conductorId: null, precio: 55000, actualizadoAt: '2026-11-01T00:00:00Z' },
  ]
  const propias: Tarifa[] = [
    { destinoId: 'rosario', conductorId: 'ana', precio: 48000, actualizadoAt: '2026-11-20T00:00:00Z' },
  ]

  it('usa la tarifa propia, si no la base marcada como referencia, y si no ninguna', () => {
    expect(resolverTarifas(['rosario', 'aeropuerto', 'canada'], propias, base)).toEqual([
      { destinoId: 'rosario', tarifa: propias[0], esReferencia: false },
      { destinoId: 'aeropuerto', tarifa: base[1], esReferencia: true },
      { destinoId: 'canada', tarifa: null, esReferencia: false },
    ])
  })

  it('ignora como base las filas que tienen conductor', () => {
    const baseConError: Tarifa[] = [{ destinoId: 'rosario', conductorId: 'beto', precio: 1, actualizadoAt: '2026-11-01T00:00:00Z' }]
    expect(resolverTarifas(['rosario'], [], baseConError)).toEqual([{ destinoId: 'rosario', tarifa: null, esReferencia: false }])
  })
})
```

- [ ] **Paso 2: Escribir los tests de formato**

Crear `src/lib/dominio/formato.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { fechaLarga, formatearPrecio, horaCorta } from './formato'

const AR = 'America/Argentina/Buenos_Aires'

describe('formatearPrecio', () => {
  // es-AR separa "$" del número con un espacio duro (U+00A0).
  it.each([
    [15000, '$ 15.000'],
    [1234567, '$ 1.234.567'],
    [0, '$ 0'],
  ])('%i → %s', (pesos, esperado) => {
    expect(formatearPrecio(pesos)).toBe(esperado)
  })
})

describe('fechaLarga', () => {
  it('formatea día de la semana, número y mes en Argentina', () => {
    expect(fechaLarga(new Date('2026-11-12T10:00:00Z'), AR)).toBe('jueves 12 de noviembre')
  })
})

describe('horaCorta', () => {
  it('formatea en 24 h con la hora de Argentina', () => {
    expect(horaCorta(new Date('2026-11-12T10:00:00Z'), AR)).toBe('07:00')
  })

  it('la medianoche es 00:00', () => {
    expect(horaCorta(new Date('2026-11-12T03:00:00Z'), AR)).toBe('00:00')
  })
})
```

- [ ] **Paso 3: Correr los tests y confirmar que fallan**

Run: `pnpm test src/lib/dominio/tarifas.test.ts src/lib/dominio/formato.test.ts`
Esperado: FAIL, "Failed to resolve import".

- [ ] **Paso 4: Implementar las tarifas**

Crear `src/lib/dominio/tarifas.ts`:

```ts
export const DIAS_TARIFA_DESACTUALIZADA = 60
const DIA_MS = 86_400_000

export function antiguedadTarifa(actualizadoAt: Date | string, ahora: Date): { dias: number; desactualizada: boolean } {
  const instante = typeof actualizadoAt === 'string' ? Date.parse(actualizadoAt) : actualizadoAt.getTime()
  if (!Number.isFinite(instante)) throw new Error('Fecha de actualización inválida')
  const dias = Math.max(0, Math.floor((ahora.getTime() - instante) / DIA_MS))
  return { dias, desactualizada: dias > DIAS_TARIFA_DESACTUALIZADA }
}

export type Tarifa = {
  destinoId: string
  /** null = tarifa base de la localidad. */
  conductorId: string | null
  precio: number
  actualizadoAt: string
}

export type TarifaParaDestino = {
  destinoId: string
  tarifa: Tarifa | null
  /** true cuando se muestra la tarifa base porque el conductor no cargó la suya. */
  esReferencia: boolean
}

/** Para cada destino, la tarifa del conductor o, si no tiene, la base de la localidad (spec 8.3). */
export function resolverTarifas(
  destinoIds: readonly string[],
  propias: readonly Tarifa[],
  base: readonly Tarifa[],
): TarifaParaDestino[] {
  const propiasPorDestino = new Map(propias.map((t) => [t.destinoId, t]))
  const basePorDestino = new Map(base.filter((t) => t.conductorId === null).map((t) => [t.destinoId, t]))
  return destinoIds.map((destinoId) => {
    const propia = propiasPorDestino.get(destinoId)
    if (propia) return { destinoId, tarifa: propia, esReferencia: false }
    const referencia = basePorDestino.get(destinoId)
    return { destinoId, tarifa: referencia ?? null, esReferencia: referencia !== undefined }
  })
}
```

- [ ] **Paso 5: Implementar los formatos**

Crear `src/lib/dominio/formato.ts`:

```ts
const formateadorPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatearPrecio(pesos: number): string {
  return formateadorPrecio.format(pesos)
}

/** "jueves 12 de noviembre" */
export function fechaLarga(instante: Date, zona: string): string {
  const partes = new Intl.DateTimeFormat('es-AR', {
    timeZone: zona,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).formatToParts(instante)
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value ?? ''
  return `${valor('weekday')} ${valor('day')} de ${valor('month')}`
}

/** "07:00" */
export function horaCorta(instante: Date, zona: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: zona,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instante)
}
```

- [ ] **Paso 6: Correr los tests**

Run: `pnpm test src/lib/dominio/tarifas.test.ts src/lib/dominio/formato.test.ts`
Esperado: PASS (tarifas 7, formato 6).

- [ ] **Paso 7: Commit**

```bash
git add src/lib/dominio/tarifas.ts src/lib/dominio/tarifas.test.ts src/lib/dominio/formato.ts src/lib/dominio/formato.test.ts
git commit -m "feat: resolver tarifas por destino y formatear precios y fechas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 5: Dominio de teléfonos, contacto y slugs

**Archivos:**
- Crear: `src/lib/dominio/telefono.ts`, `src/lib/dominio/telefono.test.ts`
- Crear: `src/lib/dominio/contacto.ts`, `src/lib/dominio/contacto.test.ts`
- Crear: `src/lib/dominio/slug.ts`, `src/lib/dominio/slug.test.ts`

**Interfaces:**
- Consume: `fechaLarga` y `horaCorta` de `@/lib/dominio/formato`.
- Produce (`@/lib/dominio/telefono`):
  - `normalizarTelefonoAR(entrada: string, opciones: { celular: boolean }): string | null`
  - `formatearTelefono(e164: string): string`
  - `esCelularAR(e164: string): boolean`
- Produce (`@/lib/dominio/contacto`):
  - `primerNombre(nombre: string): string`
  - `linkLlamada(e164: string): string`
  - `linkWhatsApp(e164: string, mensaje: string): string`
  - `mensajeContacto(p: { nombreConductor: string; nombreApp: string }): string`
  - `mensajeReservaViaje(p: { nombreConductor: string; destino: string; saleAt: Date; lugares: number; zonaHoraria: string }): string`
- Produce (`@/lib/dominio/slug`):
  - `LARGO_MAXIMO_SLUG = 60`
  - `slugify(texto: string): string`
  - `slugUnico(base: string, existentes: ReadonlySet<string>): string`

- [ ] **Paso 1: Instalar libphonenumber-js**

```bash
pnpm add -E libphonenumber-js@1.13.17
```

- [ ] **Paso 2: Escribir los tests de teléfono**

Los resultados esperados se verificaron contra libphonenumber-js 1.13.17.

Crear `src/lib/dominio/telefono.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { esCelularAR, formatearTelefono, normalizarTelefonoAR } from './telefono'

describe('normalizarTelefonoAR', () => {
  it.each([
    ['3476 656875', true, '+5493476656875'],
    ['3476 656875', false, '+543476656875'],
    ['03476 15656875', false, '+5493476656875'], // el "15" delata que es celular
    ['+54 9 3476 656875', true, '+5493476656875'],
    ['0341 156677071', true, '+5493416677071'],
    ['341 6677071', false, '+543416677071'],
    ['11 2345 6789', true, '+5491123456789'],
    ['+54 3476 656875', true, '+5493476656875'],
  ] as const)('"%s" (celular: %s) → %s', (entrada, celular, esperado) => {
    expect(normalizarTelefonoAR(entrada, { celular })).toBe(esperado)
  })

  it.each(['15 2345 6789', '123', '+1 202 555 0123', '', 'abc'])('rechaza "%s"', (entrada) => {
    expect(normalizarTelefonoAR(entrada, { celular: true })).toBeNull()
  })
})

describe('formatearTelefono', () => {
  it('muestra el formato internacional legible', () => {
    expect(formatearTelefono('+5493476656875')).toBe('+54 9 3476 65 6875')
  })

  it('si no puede parsear, devuelve el texto tal cual', () => {
    expect(formatearTelefono('no-es-un-telefono')).toBe('no-es-un-telefono')
  })
})

describe('esCelularAR', () => {
  it('los celulares argentinos empiezan con +549', () => {
    expect(esCelularAR('+5493476656875')).toBe(true)
    expect(esCelularAR('+543476656875')).toBe(false)
  })
})
```

- [ ] **Paso 3: Escribir los tests de contacto**

Crear `src/lib/dominio/contacto.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { linkLlamada, linkWhatsApp, mensajeContacto, mensajeReservaViaje, primerNombre } from './contacto'

const AR = 'America/Argentina/Buenos_Aires'

describe('primerNombre', () => {
  it('toma la primera palabra sin espacios extra', () => {
    expect(primerNombre('  Ana   María Pérez ')).toBe('Ana')
  })
})

describe('links', () => {
  it('arma el link de llamada', () => {
    expect(linkLlamada('+5493476656875')).toBe('tel:+5493476656875')
  })

  it('arma el link de WhatsApp con el mensaje codificado', () => {
    expect(linkWhatsApp('+5493476656875', 'Hola Ana, ¿todo bien?')).toBe(
      'https://wa.me/5493476656875?text=Hola%20Ana%2C%20%C2%BFtodo%20bien%3F',
    )
  })
})

describe('mensajes', () => {
  it('mensaje de contacto general', () => {
    expect(mensajeContacto({ nombreConductor: 'Diego Ruiz', nombreApp: 'transporte' })).toBe(
      'Hola Diego, te escribo desde transporte. Necesito un remis.',
    )
  })

  it('reserva de un lugar en un viaje compartido', () => {
    expect(
      mensajeReservaViaje({
        nombreConductor: 'Bruno Gómez',
        destino: 'Rosario',
        saleAt: new Date('2026-11-12T10:00:00Z'),
        lugares: 1,
        zonaHoraria: AR,
      }),
    ).toBe('Hola Bruno, quiero reservar 1 lugar para el viaje a Rosario del jueves 12 de noviembre a las 07:00.')
  })

  it('reserva de varios lugares', () => {
    expect(
      mensajeReservaViaje({
        nombreConductor: 'Bruno',
        destino: 'Rosario',
        saleAt: new Date('2026-11-12T10:00:00Z'),
        lugares: 3,
        zonaHoraria: AR,
      }),
    ).toContain('quiero reservar 3 lugares para el viaje a Rosario')
  })
})
```

- [ ] **Paso 4: Escribir los tests de slug**

Crear `src/lib/dominio/slug.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { LARGO_MAXIMO_SLUG, slugify, slugUnico } from './slug'

describe('slugify', () => {
  it.each([
    ['Diego Scattolini', 'diego-scattolini'],
    ['Almirón Mónica', 'almiron-monica'],
    ['Peña & Hijos', 'pena-hijos'],
    ['Ñandú', 'nandu'],
    ['  --Hola--  ', 'hola'],
    ['', ''],
  ])('"%s" → "%s"', (texto, esperado) => {
    expect(slugify(texto)).toBe(esperado)
  })

  it('corta en el largo máximo sin dejar un guion al final', () => {
    const resultado = slugify('palabra '.repeat(10))
    expect(resultado.length).toBeLessThanOrEqual(LARGO_MAXIMO_SLUG)
    expect(resultado.endsWith('-')).toBe(false)
  })
})

describe('slugUnico', () => {
  it('devuelve la base si está libre', () => {
    expect(slugUnico('ana', new Set())).toBe('ana')
  })

  it('agrega el primer sufijo libre', () => {
    expect(slugUnico('diego', new Set(['diego', 'diego-2']))).toBe('diego-3')
  })

  it('respeta el largo máximo al agregar el sufijo', () => {
    const base = 'a'.repeat(LARGO_MAXIMO_SLUG)
    const resultado = slugUnico(base, new Set([base]))
    expect(resultado).toBe(`${'a'.repeat(LARGO_MAXIMO_SLUG - 2)}-2`)
  })
})
```

- [ ] **Paso 5: Correr los tests y confirmar que fallan**

Run: `pnpm test src/lib/dominio/telefono.test.ts src/lib/dominio/contacto.test.ts src/lib/dominio/slug.test.ts`
Esperado: FAIL, "Failed to resolve import".

- [ ] **Paso 6: Implementar el teléfono**

Crear `src/lib/dominio/telefono.ts`:

```ts
import { parsePhoneNumberFromString } from 'libphonenumber-js'

/**
 * Normaliza un teléfono argentino a E.164 (spec 8.6).
 * Un número sin "15" ni "9" no permite saber si es celular, por eso se pregunta en el formulario.
 * Si el número trae "15" o "9", se toma como celular aunque `celular` sea false.
 */
export function normalizarTelefonoAR(entrada: string, { celular }: { celular: boolean }): string | null {
  const telefono = parsePhoneNumberFromString(entrada, 'AR')
  if (!telefono || telefono.country !== 'AR' || !telefono.isValid()) return null

  let nacional = telefono.nationalNumber
  let esCelular = celular
  if (nacional.length === 11 && nacional.startsWith('9')) {
    nacional = nacional.slice(1)
    esCelular = true
  }
  if (nacional.length !== 10) return null

  const e164 = esCelular ? `+549${nacional}` : `+54${nacional}`
  const verificado = parsePhoneNumberFromString(e164)
  return verificado?.isValid() ? e164 : null
}

export function formatearTelefono(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164
}

export function esCelularAR(e164: string): boolean {
  return e164.startsWith('+549')
}
```

- [ ] **Paso 7: Implementar el contacto**

Crear `src/lib/dominio/contacto.ts`:

```ts
import { fechaLarga, horaCorta } from './formato'

export function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? ''
}

export function linkLlamada(e164: string): string {
  return `tel:${e164}`
}

export function linkWhatsApp(e164: string, mensaje: string): string {
  return `https://wa.me/${e164.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`
}

export function mensajeContacto({ nombreConductor, nombreApp }: { nombreConductor: string; nombreApp: string }): string {
  return `Hola ${primerNombre(nombreConductor)}, te escribo desde ${nombreApp}. Necesito un remis.`
}

export function mensajeReservaViaje({
  nombreConductor,
  destino,
  saleAt,
  lugares,
  zonaHoraria,
}: {
  nombreConductor: string
  destino: string
  saleAt: Date
  lugares: number
  zonaHoraria: string
}): string {
  const textoLugares = lugares === 1 ? '1 lugar' : `${lugares} lugares`
  return (
    `Hola ${primerNombre(nombreConductor)}, quiero reservar ${textoLugares} para el viaje a ${destino} ` +
    `del ${fechaLarga(saleAt, zonaHoraria)} a las ${horaCorta(saleAt, zonaHoraria)}.`
  )
}
```

- [ ] **Paso 8: Implementar el slug**

Crear `src/lib/dominio/slug.ts`:

```ts
export const LARGO_MAXIMO_SLUG = 60

/** Debe producir valores que cumplan el CHECK de la base: ^[a-z0-9]+(-[a-z0-9]+)*$ */
export function slugify(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LARGO_MAXIMO_SLUG)
    .replace(/-+$/g, '')
}

export function slugUnico(base: string, existentes: ReadonlySet<string>): string {
  if (!existentes.has(base)) return base
  for (let n = 2; ; n++) {
    const sufijo = `-${n}`
    const candidato = `${base.slice(0, LARGO_MAXIMO_SLUG - sufijo.length).replace(/-+$/g, '')}${sufijo}`
    if (!existentes.has(candidato)) return candidato
  }
}
```

- [ ] **Paso 9: Correr todos los tests**

Run: `pnpm test`
Esperado: PASS en todos los archivos (telefono 16, contacto 6, slug 10, más los anteriores).

- [ ] **Paso 10: Commit**

```bash
git add package.json pnpm-lock.yaml src/lib/dominio
git commit -m "feat: normalizar teléfonos, armar links de contacto y generar slugs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 6: Supabase local

**Archivos:**
- Crear: `supabase/config.jsonc` (generado y editado), `supabase/seed.sql` (vacío por ahora), `scripts/supabase-env-local.mjs`, `.env.example`
- Modificar: `package.json` (scripts)

**Interfaces:**
- Produce: los scripts `db:start`, `db:stop`, `db:reset`, `db:test`, `db:types`, `db:advisors` y `env:local`. Genera `.env.local` con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

Requisito: Docker corriendo. La primera vez `supabase start` descarga varias imágenes y puede tardar varios minutos.

- [ ] **Paso 1: Instalar la CLI de Supabase como dependencia del proyecto**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm add -D -E supabase@3.4.0
pnpm exec supabase --version
```

Esperado: `3.4.0`. Si pnpm avisa que bloqueó el script de instalación de `supabase`, agregar `supabase: true` bajo `allowBuilds` en `pnpm-workspace.yaml` y volver a correr `pnpm install`.

- [ ] **Paso 2: Inicializar Supabase**

```bash
pnpm exec supabase init
```

Si pregunta por configuraciones de VS Code, IntelliJ o Deno, responder `N`. Esperado: crea `supabase/config.jsonc` y `supabase/.gitignore`. La CLI 3.x genera JSONC, no TOML.

- [ ] **Paso 3: Ajustar `supabase/config.jsonc`**

Editar estas claves (dejar el resto como está):

```jsonc
"project_id": "transporte",
"api": {
  // Igual que en Supabase hospedado desde 2026-10-30: las tablas nuevas NO se exponen solas.
  "auto_expose_new_tables": false
},
"auth": {
  "site_url": "http://localhost:3000",
  "additional_redirect_urls": ["http://localhost:3000/auth/callback"],
  "enable_signup": true,
  "enable_anonymous_sign_ins": false,
  "email": {
    // Solo para usuarios de prueba de los tests E2E en local. En staging y producción va deshabilitado (plan 5).
    "enabled": true,
    "enable_confirmations": false
  }
}
```

El proveedor Google se configura en el plan 3. Verificar la configuración:

```bash
pnpm exec supabase config validate
```

Esperado: sin errores.

- [ ] **Paso 4: Crear el seed vacío y los scripts**

Crear `supabase/seed.sql`:

```sql
-- Datos FICTICIOS para desarrollo local. Se completa en la tarea 11.
```

```bash
pnpm pkg set scripts.db:start="supabase start"
pnpm pkg set scripts.db:stop="supabase stop"
pnpm pkg set scripts.db:reset="supabase db reset"
pnpm pkg set scripts.db:test="supabase test db"
pnpm pkg set scripts.db:types="supabase gen types typescript > src/lib/supabase/database.types.ts"
pnpm pkg set scripts.db:advisors="supabase db advisors --type security"
pnpm pkg set scripts.env:local="node scripts/supabase-env-local.mjs"
```

- [ ] **Paso 5: Crear el script que genera `.env.local`**

Crear `scripts/supabase-env-local.mjs`:

```js
// Genera .env.local con la URL y la clave publicable de Supabase local.
// Nunca escribe la clave secreta: la app no la usa.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const salida = execFileSync('pnpm', ['exec', 'supabase', 'status', '-o', 'env'], { encoding: 'utf8' })

const valores = Object.fromEntries(
  salida
    .split('\n')
    .map((linea) => /^([A-Z0-9_]+)="?(.*?)"?$/.exec(linea.trim()))
    .filter((coincidencia) => coincidencia !== null)
    .map((coincidencia) => [coincidencia[1], coincidencia[2]]),
)

for (const clave of ['API_URL', 'PUBLISHABLE_KEY']) {
  if (!valores[clave]) {
    console.error(`Falta ${clave} en la salida de "supabase status". ¿Está corriendo "pnpm db:start"?`)
    process.exit(1)
  }
}

writeFileSync(
  '.env.local',
  [
    '# Generado por scripts/supabase-env-local.mjs. No commitear.',
    `NEXT_PUBLIC_SUPABASE_URL=${valores.API_URL}`,
    `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${valores.PUBLISHABLE_KEY}`,
    '',
  ].join('\n'),
)
console.log('.env.local actualizado')
```

Crear `.env.example`:

```bash
# Se genera con `pnpm env:local` a partir de `supabase status`.
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

- [ ] **Paso 6: Levantar Supabase y generar el entorno**

```bash
pnpm db:start
pnpm env:local
cat .env.local
```

Esperado: `supabase start` termina mostrando Project URL `http://127.0.0.1:54321` y las claves Publishable y Secret. `.env.local` tiene las dos variables con valores (la clave empieza con `sb_publishable_`).

- [ ] **Paso 7: Commit**

```bash
git add package.json pnpm-lock.yaml supabase/config.jsonc supabase/.gitignore supabase/seed.sql scripts/supabase-env-local.mjs .env.example
git commit -m "chore: configurar Supabase local con la CLI 3.4

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 7: Migración del esquema base

**Archivos:**
- Crear: `supabase/migrations/<timestamp>_esquema_base.sql` (lo crea la CLI)
- Crear: `supabase/tests/01_esquema_test.sql` (lo crea la CLI)

**Interfaces:**
- Produce:
  - Tipos `rol_usuario`, `estado_conductor`, `origen_conductor`, `franja_turno` y `estado_viaje`.
  - Las 12 tablas de la spec (sección 7), con RLS habilitado y **sin políticas**, es decir, cerradas hasta la tarea 8.
  - El esquema `private` y la revocación por defecto de `EXECUTE` a `PUBLIC`.
  - El trigger que crea `perfiles` al registrarse un usuario.

- [ ] **Paso 1: Crear los archivos con la CLI**

```bash
pnpm exec supabase migration new esquema_base
pnpm exec supabase test new 01_esquema
```

Esperado: `supabase/migrations/<timestamp>_esquema_base.sql` y `supabase/tests/01_esquema_test.sql`.

- [ ] **Paso 2: Escribir el test del esquema**

Reemplazar el contenido de `supabase/tests/01_esquema_test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Tablas -----------------------------------------------------------------
select has_table('public', 'localidades', 'existe localidades');
select has_table('public', 'perfiles', 'existe perfiles');
select has_table('public', 'conductores', 'existe conductores');
select has_table('public', 'servicios', 'existe servicios');
select has_table('public', 'conductor_servicios', 'existe conductor_servicios');
select has_table('public', 'turnos_guardia', 'existe turnos_guardia');
select has_table('public', 'destinos', 'existe destinos');
select has_table('public', 'tarifas', 'existe tarifas');
select has_table('public', 'viajes_compartidos', 'existe viajes_compartidos');
select has_table('public', 'disponibilidades', 'existe disponibilidades');
select has_table('public', 'invitaciones', 'existe invitaciones');
select has_table('public', 'intentos_reclamo', 'existe intentos_reclamo');

select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'todas las tablas de public tienen RLS habilitado'
);

-- Datos de prueba (se descartan con el rollback) -------------------------
truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-uno', 'Pueblo Uno', 'Santa Fe'),
  ('10000000-0000-4000-8000-000000000002', 'pueblo-dos', 'Pueblo Dos', 'Santa Fe');

insert into public.conductores (id, localidad_id, slug, nombre, telefono, estado, visible, origen, consentimiento_at) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'uno', 'Conductor Uno', '+5493476000001', 'activo', true, 'admin', now()),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'dos', 'Conductor Dos', '+5493476000002', 'activo', true, 'admin', now());

insert into public.destinos (id, localidad_id, nombre) values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario');

insert into public.tarifas (localidad_id, destino_id, conductor_id, precio) values
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 1000);

insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id) values
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'dia', '20000000-0000-4000-8000-000000000001');

-- Restricciones ----------------------------------------------------------
select throws_ok(
  $$insert into public.localidades (slug, nombre, provincia, inicio_turno_dia, inicio_turno_noche)
    values ('mal-orden', 'Mal Orden', 'Santa Fe', '22:00', '06:00')$$,
  '23514', null, 'el turno día debe empezar antes que el turno noche'
);

select throws_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono, origen)
    values ('10000000-0000-4000-8000-000000000001', 'sin-mas', 'Sin Más', '3476656875', 'admin')$$,
  '23514', null, 'el teléfono debe estar en formato E.164'
);

select throws_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono, visible, origen)
    values ('10000000-0000-4000-8000-000000000001', 'sin-consentimiento', 'Sin Consentimiento', '+5493476000009', true, 'admin')$$,
  '23514', null, 'un conductor visible necesita consentimiento'
);

select throws_ok(
  $$insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
    values ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'dia', '20000000-0000-4000-8000-000000000001')$$,
  '23505', null, 'un solo conductor por localidad, fecha y franja'
);

select throws_ok(
  $$insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
    values ('10000000-0000-4000-8000-000000000001', '2026-12-02', 'dia', '20000000-0000-4000-8000-000000000002')$$,
  '23503', null, 'el conductor del turno debe ser de la misma localidad'
);

select throws_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 2000)$$,
  '23505', null, 'una sola tarifa base por destino'
);

select throws_ok(
  $$insert into public.viajes_compartidos
      (localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
            'Totoras', 'Rosario', now() + interval '1 day', 3, 4, 1000)$$,
  '23514', null, 'no puede haber más lugares libres que totales'
);

-- Perfil automático -----------------------------------------------------
insert into auth.users (id, email) values ('30000000-0000-4000-8000-000000000001', 'nuevo@prueba.local');

select results_eq(
  $$select rol::text from public.perfiles where id = '30000000-0000-4000-8000-000000000001'$$,
  array['conductor'],
  'al crear un usuario se crea su perfil con rol conductor'
);

select * from finish();
rollback;
```

- [ ] **Paso 3: Correr el test y confirmar que falla**

```bash
pnpm db:reset
pnpm exec supabase test db supabase/tests/01_esquema_test.sql
```

Esperado: FAIL ("Table public.localidades should exist" y errores de relaciones inexistentes).

- [ ] **Paso 4: Escribir la migración**

Reemplazar el contenido de `supabase/migrations/<timestamp>_esquema_base.sql`:

```sql
-- =====================================================================
-- transporte · Esquema base
-- Tablas, tipos, restricciones e índices. Todas las tablas quedan con
-- RLS habilitado y SIN políticas (cerradas). Las políticas y los GRANT
-- están en la migración "seguridad".
-- =====================================================================

-- Ninguna función creada a partir de ahora es ejecutable por PUBLIC.
-- Cada función que deba poder llamarse declara sus GRANT explícitos.
alter default privileges revoke execute on functions from public;

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.rol_usuario as enum ('conductor', 'admin');
create type public.estado_conductor as enum ('pendiente', 'activo', 'suspendido');
create type public.origen_conductor as enum ('admin', 'registro');
create type public.franja_turno as enum ('dia', 'noche');
create type public.estado_viaje as enum ('publicado', 'cancelado');

-- ---------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------
create function private.tocar_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function private.tocar_actualizado_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- localidades
-- ---------------------------------------------------------------------
create table public.localidades (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint localidades_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null
    constraint localidades_nombre_largo check (char_length(nombre) between 2 and 80),
  provincia text not null
    constraint localidades_provincia_largo check (char_length(provincia) between 2 and 80),
  zona_horaria text not null default 'America/Argentina/Buenos_Aires',
  inicio_turno_dia time not null default '06:00',
  inicio_turno_noche time not null default '22:00',
  activa boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localidades_turnos_orden check (inicio_turno_dia < inicio_turno_noche)
);

create trigger localidades_updated_at
  before update on public.localidades
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- perfiles (1 a 1 con auth.users)
-- ---------------------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol public.rol_usuario not null default 'conductor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger perfiles_updated_at
  before update on public.perfiles
  for each row execute function private.tocar_updated_at();

create function private.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function private.crear_perfil();

-- ---------------------------------------------------------------------
-- conductores
-- ---------------------------------------------------------------------
create table public.conductores (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null
    constraint conductores_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  nombre text not null
    constraint conductores_nombre_largo check (char_length(nombre) between 2 and 80),
  foto_path text
    constraint conductores_foto_path_largo check (char_length(foto_path) <= 200),
  telefono text not null
    constraint conductores_telefono_e164 check (telefono ~ '^\+[1-9][0-9]{7,14}$'),
  whatsapp text
    constraint conductores_whatsapp_e164 check (whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  bio text
    constraint conductores_bio_largo check (char_length(bio) <= 500),
  vehiculo_marca text
    constraint conductores_vehiculo_marca_largo check (char_length(vehiculo_marca) <= 40),
  vehiculo_modelo text
    constraint conductores_vehiculo_modelo_largo check (char_length(vehiculo_modelo) <= 40),
  vehiculo_color text
    constraint conductores_vehiculo_color_largo check (char_length(vehiculo_color) <= 30),
  vehiculo_lugares smallint
    constraint conductores_vehiculo_lugares_rango check (vehiculo_lugares between 1 and 20),
  estado public.estado_conductor not null default 'pendiente',
  visible boolean not null default false,
  origen public.origen_conductor not null default 'registro',
  consentimiento_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conductores_slug_unico unique (localidad_id, slug),
  -- Permite claves foráneas compuestas que garantizan la misma localidad.
  constraint conductores_id_localidad unique (id, localidad_id),
  constraint conductores_visible_requiere_consentimiento check (not visible or consentimiento_at is not null)
);

create trigger conductores_updated_at
  before update on public.conductores
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- servicios y conductor_servicios
-- ---------------------------------------------------------------------
create table public.servicios (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint servicios_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null
    constraint servicios_nombre_largo check (char_length(nombre) between 2 and 60),
  icono text
    constraint servicios_icono_largo check (char_length(icono) <= 40),
  created_at timestamptz not null default now()
);

create table public.conductor_servicios (
  conductor_id uuid not null references public.conductores (id) on delete cascade,
  servicio_id uuid not null references public.servicios (id) on delete cascade,
  primary key (conductor_id, servicio_id)
);

create index conductor_servicios_servicio_idx on public.conductor_servicios (servicio_id);

-- ---------------------------------------------------------------------
-- turnos_guardia
-- ---------------------------------------------------------------------
create table public.turnos_guardia (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  fecha date not null,
  franja public.franja_turno not null,
  conductor_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint turnos_guardia_unico unique (localidad_id, fecha, franja),
  constraint turnos_guardia_conductor_fk foreign key (conductor_id, localidad_id)
    references public.conductores (id, localidad_id)
);

create index turnos_guardia_conductor_idx on public.turnos_guardia (conductor_id, fecha);

create trigger turnos_guardia_updated_at
  before update on public.turnos_guardia
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- destinos
-- ---------------------------------------------------------------------
create table public.destinos (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  nombre text not null
    constraint destinos_nombre_largo check (char_length(nombre) between 2 and 60),
  orden smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint destinos_nombre_unico unique (localidad_id, nombre),
  constraint destinos_id_localidad unique (id, localidad_id)
);

create trigger destinos_updated_at
  before update on public.destinos
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- tarifas (conductor_id null = tarifa base de la localidad)
-- ---------------------------------------------------------------------
create table public.tarifas (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  destino_id uuid not null,
  conductor_id uuid,
  precio integer not null
    constraint tarifas_precio_rango check (precio between 0 and 100000000),
  nota text
    constraint tarifas_nota_largo check (char_length(nota) <= 140),
  created_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  constraint tarifas_unica unique nulls not distinct (destino_id, conductor_id),
  constraint tarifas_destino_fk foreign key (destino_id, localidad_id)
    references public.destinos (id, localidad_id) on delete cascade,
  constraint tarifas_conductor_fk foreign key (conductor_id, localidad_id)
    references public.conductores (id, localidad_id) on delete cascade
);

create index tarifas_conductor_idx on public.tarifas (conductor_id);
create index tarifas_localidad_idx on public.tarifas (localidad_id);

create trigger tarifas_actualizado_at
  before update on public.tarifas
  for each row execute function private.tocar_actualizado_at();

-- ---------------------------------------------------------------------
-- viajes_compartidos
-- ---------------------------------------------------------------------
create table public.viajes_compartidos (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  conductor_id uuid not null,
  origen text not null
    constraint viajes_origen_largo check (char_length(origen) between 2 and 80),
  destino text not null
    constraint viajes_destino_largo check (char_length(destino) between 2 and 80),
  sale_at timestamptz not null,
  lugares_total smallint not null
    constraint viajes_lugares_total_rango check (lugares_total between 1 and 20),
  lugares_libres smallint not null,
  precio_por_persona integer not null
    constraint viajes_precio_rango check (precio_por_persona between 0 and 100000000),
  punto_encuentro text
    constraint viajes_punto_encuentro_largo check (char_length(punto_encuentro) <= 120),
  notas text
    constraint viajes_notas_largo check (char_length(notas) <= 300),
  estado public.estado_viaje not null default 'publicado',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint viajes_lugares_libres_rango check (lugares_libres between 0 and lugares_total),
  constraint viajes_conductor_fk foreign key (conductor_id, localidad_id)
    references public.conductores (id, localidad_id) on delete cascade
);

create index viajes_localidad_sale_idx on public.viajes_compartidos (localidad_id, sale_at);
create index viajes_conductor_idx on public.viajes_compartidos (conductor_id);

create trigger viajes_updated_at
  before update on public.viajes_compartidos
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- disponibilidades (tabla publicada en Realtime; solo datos públicos)
-- ---------------------------------------------------------------------
create table public.disponibilidades (
  conductor_id uuid primary key,
  localidad_id uuid not null,
  hasta timestamptz not null,
  updated_at timestamptz not null default now(),
  constraint disponibilidades_conductor_fk foreign key (conductor_id, localidad_id)
    references public.conductores (id, localidad_id) on delete cascade
);

create index disponibilidades_localidad_idx on public.disponibilidades (localidad_id, hasta);

create trigger disponibilidades_updated_at
  before update on public.disponibilidades
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- invitaciones (solo se guarda el hash del token)
-- ---------------------------------------------------------------------
create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  conductor_id uuid not null references public.conductores (id) on delete cascade,
  token_hash text not null unique,
  expira_at timestamptz not null,
  usado_at timestamptz,
  creado_por uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index invitaciones_conductor_idx on public.invitaciones (conductor_id);
create index invitaciones_creado_por_idx on public.invitaciones (creado_por);

-- ---------------------------------------------------------------------
-- intentos_reclamo (límite de intentos de reclamar invitaciones)
-- ---------------------------------------------------------------------
create table public.intentos_reclamo (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  exitoso boolean not null,
  creado_at timestamptz not null default now()
);

create index intentos_reclamo_usuario_idx on public.intentos_reclamo (user_id, creado_at);

-- ---------------------------------------------------------------------
-- RLS habilitado en todas las tablas (cerradas hasta definir políticas)
-- ---------------------------------------------------------------------
alter table public.localidades enable row level security;
alter table public.perfiles enable row level security;
alter table public.conductores enable row level security;
alter table public.servicios enable row level security;
alter table public.conductor_servicios enable row level security;
alter table public.turnos_guardia enable row level security;
alter table public.destinos enable row level security;
alter table public.tarifas enable row level security;
alter table public.viajes_compartidos enable row level security;
alter table public.disponibilidades enable row level security;
alter table public.invitaciones enable row level security;
alter table public.intentos_reclamo enable row level security;
```

- [ ] **Paso 5: Aplicar y correr el test**

```bash
pnpm db:reset
pnpm exec supabase test db supabase/tests/01_esquema_test.sql
```

Esperado: `ok 1` … `ok 21` y "All tests successful".

- [ ] **Paso 6: Commit**

```bash
git add supabase/migrations supabase/tests
git commit -m "feat: crear el esquema base de la base de datos

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 8: Migración de seguridad (RLS, permisos y protección de columnas)

**Archivos:**
- Crear: `supabase/migrations/<timestamp>_seguridad.sql`
- Crear: `supabase/tests/02_rls_test.sql`

**Interfaces:**
- Consume: las tablas de la tarea 7.
- Produce:
  - Funciones `private.es_admin(): boolean`, `private.mi_conductor(): uuid` y `private.mi_conductor_editable(): uuid` (EXECUTE para `authenticated`).
  - Trigger `conductores_proteger`.
  - Los GRANT y las políticas RLS de la spec (sección 9.2).
  - `public.disponibilidades` agregada a la publicación `supabase_realtime`.
- **Columnas públicas de `conductores` para `anon`** (el plan 2 las usa al leer): `id, localidad_id, slug, nombre, foto_path, telefono, whatsapp, bio, vehiculo_marca, vehiculo_modelo, vehiculo_color, vehiculo_lugares, estado, visible, created_at, updated_at`.

- [ ] **Paso 1: Crear los archivos**

```bash
pnpm exec supabase migration new seguridad
pnpm exec supabase test new 02_rls
```

- [ ] **Paso 2: Escribir el test de RLS**

Reemplazar el contenido de `supabase/tests/02_rls_test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(53);

-- =====================================================================
-- Datos de prueba
--   Ana:   activa y visible (usuario ...0a)
--   Beto:  activo pero oculto, sin consentimiento (usuario ...0b)
--   Carla: pendiente, sin cuenta
--   Darío: suspendido (usuario ...0d)
--   Usuario ...0e: sin conductor (se registra en el test)
--   Usuario ...0f: admin
-- =====================================================================
truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local'),
  ('30000000-0000-4000-8000-00000000000b', 'beto@prueba.local'),
  ('30000000-0000-4000-8000-00000000000d', 'dario@prueba.local'),
  ('30000000-0000-4000-8000-00000000000e', 'nuevo@prueba.local'),
  ('30000000-0000-4000-8000-00000000000f', 'admin@prueba.local');

update public.perfiles set rol = 'admin' where id = '30000000-0000-4000-8000-00000000000f';

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.conductores (id, localidad_id, user_id, slug, nombre, telefono, estado, visible, origen, consentimiento_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana Visible', '+5493476000001', 'activo', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000b', 'beto', 'Beto Oculto', '+5493476000002', 'activo', false, 'admin', null),
  ('20000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000001', null, 'carla', 'Carla Pendiente', '+5493476000003', 'pendiente', false, 'registro', now()),
  ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000d', 'dario', 'Dario Suspendido', '+5493476000004', 'suspendido', true, 'admin', now());

insert into public.servicios (id, slug, nombre) values
  ('40000000-0000-4000-8000-000000000001', 'aeropuerto', 'Aeropuerto'),
  ('40000000-0000-4000-8000-000000000002', 'mascotas', 'Mascotas');

insert into public.conductor_servicios (conductor_id, servicio_id) values
  ('20000000-0000-4000-8000-00000000000a', '40000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-00000000000b', '40000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-00000000000d', '40000000-0000-4000-8000-000000000001');

insert into public.destinos (id, localidad_id, nombre) values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Aeropuerto');

insert into public.tarifas (localidad_id, destino_id, conductor_id, precio) values
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 20000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 22000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 21000),
  ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000d', 19000);

insert into public.viajes_compartidos (id, localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona, estado) values
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'publicado'),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() - interval '1 day', 4, 3, 12000, 'publicado'),
  ('60000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '2 days', 4, 3, 12000, 'cancelado'),
  ('60000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'publicado'),
  ('60000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000d', 'Totoras', 'Rosario', now() + interval '1 day', 4, 3, 12000, 'publicado');

insert into public.disponibilidades (conductor_id, localidad_id, hasta) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours'),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours'),
  ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', now() + interval '2 hours');

insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id) values
  ('10000000-0000-4000-8000-000000000001', current_date, 'dia', '20000000-0000-4000-8000-00000000000b');

-- =====================================================================
-- Anónimo (16)
-- =====================================================================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select results_eq($$select slug from public.conductores order by slug$$, array['ana'],
  'anon solo ve conductores activos y visibles');
select throws_ok($$select user_id from public.conductores$$, '42501', null,
  'anon no puede leer user_id');
select results_eq($$select conductor_id from public.conductor_servicios$$,
  array['20000000-0000-4000-8000-00000000000a']::uuid[],
  'anon solo ve servicios de conductores visibles');
select results_eq($$select coalesce(conductor_id::text, 'base') from public.tarifas order by 1$$,
  array['20000000-0000-4000-8000-00000000000a', 'base'],
  'anon ve la tarifa base y las de conductores visibles');
select results_eq($$select id from public.viajes_compartidos$$,
  array['60000000-0000-4000-8000-000000000001']::uuid[],
  'anon solo ve viajes publicados, futuros y de conductores visibles');
select results_eq($$select conductor_id from public.disponibilidades$$,
  array['20000000-0000-4000-8000-00000000000a']::uuid[],
  'anon solo ve disponibilidades de conductores visibles');
select is((select count(*)::int from public.turnos_guardia), 1, 'anon puede leer turnos');
select is((select count(*)::int from public.localidades), 1, 'anon puede leer localidades');
select is((select count(*)::int from public.destinos), 2, 'anon puede leer destinos');
select is((select count(*)::int from public.servicios), 2, 'anon puede leer servicios');
select throws_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono)
    values ('10000000-0000-4000-8000-000000000001', 'equis', 'Equis', '+5493476000099')$$,
  '42501', null, 'anon no puede crear conductores');
select throws_ok($$update public.destinos set nombre = 'Hackeado'$$, '42501', null,
  'anon no puede editar destinos');
select throws_ok($$select id from public.perfiles$$, '42501', null, 'anon no puede leer perfiles');
select throws_ok($$select id from public.invitaciones$$, '42501', null, 'anon no puede leer invitaciones');
select throws_ok($$select id from public.intentos_reclamo$$, '42501', null, 'anon no puede leer intentos');
select throws_ok(
  $$insert into public.disponibilidades (conductor_id, localidad_id, hasta)
    values ('20000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000001', now())$$,
  '42501', null, 'anon no puede crear disponibilidades');

-- =====================================================================
-- Ana, conductora activa (18)
-- =====================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select results_eq($$select slug from public.conductores order by slug$$, array['ana'],
  'Ana ve los conductores públicos (incluida ella)');
select lives_ok($$update public.conductores set bio = 'Hola, soy Ana' where id = '20000000-0000-4000-8000-00000000000a'$$,
  'Ana edita su bio');
select results_eq($$select bio from public.conductores where id = '20000000-0000-4000-8000-00000000000a'$$,
  array['Hola, soy Ana'], 'la bio quedó guardada');

-- RLS filtra la fila: 0 filas afectadas, sin error. Se verifica al final.
update public.conductores set bio = 'pirata' where id = '20000000-0000-4000-8000-00000000000b';

select throws_ok($$update public.conductores set estado = 'pendiente' where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana no puede cambiar su estado');
select throws_ok($$update public.conductores set visible = false where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana no puede cambiar su visibilidad');
select throws_ok($$update public.conductores set slug = 'ana-2' where id = '20000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana no puede cambiar su slug');
select lives_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000a', 30000)$$,
  'Ana crea una tarifa propia');
select throws_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000b', 30000)$$,
  '42501', null, 'Ana no puede crear tarifas de Beto');
select throws_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', null, 30000)$$,
  '42501', null, 'Ana no puede crear tarifas base');
select lives_ok(
  $$insert into public.viajes_compartidos (localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000a', 'Totoras', 'Rosario', now() + interval '3 days', 4, 4, 12000)$$,
  'Ana publica un viaje');
select throws_ok(
  $$insert into public.viajes_compartidos (localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona)
    values ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-00000000000b', 'Totoras', 'Rosario', now() + interval '3 days', 4, 4, 12000)$$,
  '42501', null, 'Ana no puede publicar viajes de Beto');
select lives_ok(
  $$insert into public.disponibilidades (conductor_id, localidad_id, hasta)
    values ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '1 hour')
    on conflict (conductor_id) do update set hasta = excluded.hasta$$,
  'Ana actualiza su disponibilidad');
select lives_ok($$delete from public.disponibilidades where conductor_id = '20000000-0000-4000-8000-00000000000a'$$,
  'Ana deja de estar disponible');
select throws_ok(
  $$insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
    values ('10000000-0000-4000-8000-000000000001', current_date, 'noche', '20000000-0000-4000-8000-00000000000a')$$,
  '42501', null, 'Ana no puede cargar guardias');
select is((select count(*)::int from public.perfiles), 1, 'Ana solo ve su propio perfil');
select throws_ok($$update public.perfiles set rol = 'admin' where id = '30000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'Ana no puede volverse admin');
select lives_ok(
  $$insert into public.conductor_servicios (conductor_id, servicio_id)
    values ('20000000-0000-4000-8000-00000000000a', '40000000-0000-4000-8000-000000000002')$$,
  'Ana agrega un servicio propio');
select throws_ok(
  $$insert into public.conductor_servicios (conductor_id, servicio_id)
    values ('20000000-0000-4000-8000-00000000000b', '40000000-0000-4000-8000-000000000002')$$,
  '42501', null, 'Ana no puede agregar servicios a Beto');

-- =====================================================================
-- Darío, suspendido (3)
-- =====================================================================
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000d","role":"authenticated"}', true);

select results_eq($$select slug from public.conductores order by slug$$, array['ana', 'dario'],
  'un suspendido ve su propio perfil');

-- RLS filtra la fila: 0 filas afectadas. Se verifica al final.
update public.conductores set bio = 'intento' where id = '20000000-0000-4000-8000-00000000000d';

select throws_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-00000000000d', 30000)$$,
  '42501', null, 'un suspendido no puede crear tarifas');
select throws_ok(
  $$insert into public.disponibilidades (conductor_id, localidad_id, hasta)
    values ('20000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000001', now() + interval '1 hour')$$,
  '42501', null, 'un suspendido no puede marcarse disponible');

-- =====================================================================
-- Usuario nuevo que se registra como conductor (3)
-- =====================================================================
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000e","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono, estado, visible, origen)
    values ('10000000-0000-4000-8000-000000000001', 'nuevo', 'Nuevo Conductor', '+5493476000005', 'activo', true, 'admin')$$,
  'un usuario nuevo puede registrarse');
select results_eq(
  $$select estado::text || '/' || visible::text || '/' || origen::text || '/' ||
           (user_id = '30000000-0000-4000-8000-00000000000e')::text
      from public.conductores where slug = 'nuevo'$$,
  array['pendiente/false/registro/true'],
  'el registro queda pendiente, oculto y a su nombre aunque intente otra cosa');
select throws_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono)
    values ('10000000-0000-4000-8000-000000000001', 'nuevo-2', 'Otro Más', '+5493476000006')$$,
  '23505', null, 'un usuario no puede tener dos perfiles de conductor');

-- =====================================================================
-- Verificaciones como postgres (2)
-- =====================================================================
reset role;

select is((select bio from public.conductores where id = '20000000-0000-4000-8000-00000000000b'), null::text,
  'Ana no pudo editar a Beto');
select is((select bio from public.conductores where id = '20000000-0000-4000-8000-00000000000d'), null::text,
  'un suspendido no puede editar su perfil');

-- =====================================================================
-- Admin (11)
-- =====================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);

select results_eq($$select slug from public.conductores order by slug$$,
  array['ana', 'beto', 'carla', 'dario', 'nuevo'], 'el admin ve todos los conductores');
select lives_ok($$update public.conductores set estado = 'activo', visible = true where id = '20000000-0000-4000-8000-00000000000c'$$,
  'el admin aprueba a un pendiente');
select lives_ok($$update public.conductores set slug = 'ana-v' where id = '20000000-0000-4000-8000-00000000000a'$$,
  'el admin puede cambiar campos administrados');
select lives_ok(
  $$insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
    values ('10000000-0000-4000-8000-000000000001', current_date, 'noche', '20000000-0000-4000-8000-00000000000a')$$,
  'el admin carga guardias');
select lives_ok(
  $$insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
    values ('10000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', null, 25000)$$,
  'el admin carga la tarifa base');
select lives_ok(
  $$insert into public.destinos (localidad_id, nombre) values ('10000000-0000-4000-8000-000000000001', 'Cañada de Gómez')$$,
  'el admin crea destinos');
select is((select count(*)::int from public.perfiles), 5, 'el admin ve todos los perfiles');
select lives_ok($$select id from public.invitaciones$$, 'el admin puede leer invitaciones');
select throws_ok($$update public.perfiles set rol = 'conductor' where id = '30000000-0000-4000-8000-00000000000a'$$,
  '42501', null, 'los roles solo se cambian por SQL, ni siquiera el admin');
select lives_ok(
  $$insert into public.conductores (localidad_id, slug, nombre, telefono, estado, visible, origen)
    values ('10000000-0000-4000-8000-000000000001', 'cargado', 'Cargado Por Admin', '+5493476000007', 'activo', false, 'admin')$$,
  'el admin carga un conductor sin cuenta');
select results_eq(
  $$select coalesce(user_id::text, 'sin-cuenta') || '/' || origen::text from public.conductores where slug = 'cargado'$$,
  array['sin-cuenta/admin'], 'el trigger no pisa los datos que carga el admin');

select * from finish();
rollback;
```

- [ ] **Paso 3: Correr el test y confirmar que falla**

```bash
pnpm exec supabase test db supabase/tests/02_rls_test.sql
```

Esperado: FAIL (sin GRANT, `anon` recibe "permission denied" en las lecturas que deberían funcionar).

- [ ] **Paso 4: Escribir la migración**

Reemplazar el contenido de `supabase/migrations/<timestamp>_seguridad.sql`:

```sql
-- =====================================================================
-- transporte · Seguridad
-- Funciones auxiliares, protección de columnas, permisos (GRANT) y
-- políticas RLS. Ver spec, sección 9.2.
-- =====================================================================

grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- Funciones auxiliares para políticas (SECURITY DEFINER para no
-- recursionar en RLS; esquema no expuesto; search_path vacío)
-- ---------------------------------------------------------------------
create function private.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles p
    where p.id = (select auth.uid()) and p.rol = 'admin'
  );
$$;

create function private.mi_conductor()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.conductores c where c.user_id = (select auth.uid());
$$;

-- Igual que mi_conductor(), pero null si está suspendido: un suspendido no escribe nada.
create function private.mi_conductor_editable()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.conductores c
  where c.user_id = (select auth.uid()) and c.estado <> 'suspendido';
$$;

grant execute on function private.es_admin() to authenticated;
grant execute on function private.mi_conductor() to authenticated;
grant execute on function private.mi_conductor_editable() to authenticated;

-- ---------------------------------------------------------------------
-- Protección de columnas administradas de conductores.
-- El admin y los conductores comparten el rol "authenticated", así que
-- los privilegios por columna no alcanzan: lo resuelve este trigger.
-- ---------------------------------------------------------------------
create function private.proteger_conductor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Migraciones, seed y funciones SECURITY DEFINER no se restringen.
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if (select private.es_admin()) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Autoregistro: siempre pendiente, oculto y a nombre de quien se registra.
    new.user_id := (select auth.uid());
    new.estado := 'pendiente';
    new.visible := false;
    new.origen := 'registro';
    new.consentimiento_at := now();
    return new;
  end if;

  if new.estado is distinct from old.estado
     or new.visible is distinct from old.visible
     or new.localidad_id is distinct from old.localidad_id
     or new.user_id is distinct from old.user_id
     or new.origen is distinct from old.origen
     or new.slug is distinct from old.slug
     or new.consentimiento_at is distinct from old.consentimiento_at then
    raise exception 'No podés modificar campos administrados del perfil'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger conductores_proteger
  before insert or update on public.conductores
  for each row execute function private.proteger_conductor();

-- ---------------------------------------------------------------------
-- Permisos (las tablas nuevas no se exponen solas a la Data API)
-- ---------------------------------------------------------------------
grant select on
  public.localidades,
  public.servicios,
  public.conductor_servicios,
  public.turnos_guardia,
  public.destinos,
  public.tarifas,
  public.viajes_compartidos,
  public.disponibilidades
to anon, authenticated;

-- anon solo ve las columnas públicas de conductores.
grant select (
  id, localidad_id, slug, nombre, foto_path, telefono, whatsapp, bio,
  vehiculo_marca, vehiculo_modelo, vehiculo_color, vehiculo_lugares,
  estado, visible, created_at, updated_at
) on public.conductores to anon;
grant select on public.conductores to authenticated;

-- Escritura: el permiso de tabla es de authenticated; las políticas deciden quién.
grant insert, update, delete on
  public.localidades,
  public.servicios,
  public.conductores,
  public.conductor_servicios,
  public.turnos_guardia,
  public.destinos,
  public.tarifas,
  public.viajes_compartidos,
  public.disponibilidades
to authenticated;

-- perfiles: solo lectura (el rol se cambia únicamente por SQL).
grant select on public.perfiles to authenticated;

-- invitaciones: solo el admin (por política).
grant select, insert, update, delete on public.invitaciones to authenticated;

-- intentos_reclamo: sin permisos. Solo la usa reclamar_invitacion().

-- ---------------------------------------------------------------------
-- Políticas: catálogos de la localidad (lectura pública, escribe el admin)
-- ---------------------------------------------------------------------
create policy "localidades: lectura pública" on public.localidades
  for select to anon, authenticated using (true);
create policy "localidades: admin gestiona" on public.localidades
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

create policy "servicios: lectura pública" on public.servicios
  for select to anon, authenticated using (true);
create policy "servicios: admin gestiona" on public.servicios
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

create policy "destinos: lectura pública" on public.destinos
  for select to anon, authenticated using (true);
create policy "destinos: admin gestiona" on public.destinos
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

create policy "turnos_guardia: lectura pública" on public.turnos_guardia
  for select to anon, authenticated using (true);
create policy "turnos_guardia: admin gestiona" on public.turnos_guardia
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- perfiles
-- ---------------------------------------------------------------------
create policy "perfiles: cada uno ve el suyo" on public.perfiles
  for select to authenticated using (id = (select auth.uid()));
create policy "perfiles: admin ve todos" on public.perfiles
  for select to authenticated using ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- conductores
-- ---------------------------------------------------------------------
create policy "conductores: lectura pública de activos visibles" on public.conductores
  for select to anon, authenticated using (estado = 'activo' and visible);
create policy "conductores: cada conductor ve el suyo" on public.conductores
  for select to authenticated using (user_id = (select auth.uid()));
create policy "conductores: autoregistro" on public.conductores
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "conductores: edición propia" on public.conductores
  for update to authenticated
  using (id = (select private.mi_conductor_editable()))
  with check (id = (select private.mi_conductor_editable()));
create policy "conductores: admin gestiona" on public.conductores
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- conductor_servicios
-- ---------------------------------------------------------------------
create policy "conductor_servicios: lectura pública" on public.conductor_servicios
  for select to anon, authenticated using (
    exists (select 1 from public.conductores c
            where c.id = conductor_id and c.estado = 'activo' and c.visible)
  );
create policy "conductor_servicios: el conductor ve los suyos" on public.conductor_servicios
  for select to authenticated using (conductor_id = (select private.mi_conductor()));
create policy "conductor_servicios: el conductor gestiona los suyos" on public.conductor_servicios
  for all to authenticated
  using (conductor_id = (select private.mi_conductor_editable()))
  with check (conductor_id = (select private.mi_conductor_editable()));
create policy "conductor_servicios: admin gestiona" on public.conductor_servicios
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- tarifas
-- ---------------------------------------------------------------------
create policy "tarifas: lectura pública" on public.tarifas
  for select to anon, authenticated using (
    conductor_id is null
    or exists (select 1 from public.conductores c
               where c.id = conductor_id and c.estado = 'activo' and c.visible)
  );
create policy "tarifas: el conductor ve las suyas" on public.tarifas
  for select to authenticated using (conductor_id = (select private.mi_conductor()));
create policy "tarifas: el conductor gestiona las suyas" on public.tarifas
  for all to authenticated
  using (conductor_id = (select private.mi_conductor_editable()))
  with check (conductor_id = (select private.mi_conductor_editable()));
create policy "tarifas: admin gestiona" on public.tarifas
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- viajes_compartidos
-- ---------------------------------------------------------------------
create policy "viajes: lectura pública" on public.viajes_compartidos
  for select to anon, authenticated using (
    estado = 'publicado'
    and sale_at > now()
    and exists (select 1 from public.conductores c
                where c.id = conductor_id and c.estado = 'activo' and c.visible)
  );
create policy "viajes: el conductor ve los suyos" on public.viajes_compartidos
  for select to authenticated using (conductor_id = (select private.mi_conductor()));
create policy "viajes: el conductor gestiona los suyos" on public.viajes_compartidos
  for all to authenticated
  using (conductor_id = (select private.mi_conductor_editable()))
  with check (conductor_id = (select private.mi_conductor_editable()));
create policy "viajes: admin gestiona" on public.viajes_compartidos
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- disponibilidades
-- ---------------------------------------------------------------------
create policy "disponibilidades: lectura pública" on public.disponibilidades
  for select to anon, authenticated using (
    exists (select 1 from public.conductores c
            where c.id = conductor_id and c.estado = 'activo' and c.visible)
  );
create policy "disponibilidades: el conductor ve la suya" on public.disponibilidades
  for select to authenticated using (conductor_id = (select private.mi_conductor()));
create policy "disponibilidades: el conductor gestiona la suya" on public.disponibilidades
  for all to authenticated
  using (conductor_id = (select private.mi_conductor_editable()))
  with check (conductor_id = (select private.mi_conductor_editable()));
create policy "disponibilidades: admin gestiona" on public.disponibilidades
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- invitaciones (solo admin; el reclamo va por función)
-- ---------------------------------------------------------------------
create policy "invitaciones: admin gestiona" on public.invitaciones
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- intentos_reclamo: RLS habilitado y sin políticas (cerrada).

-- ---------------------------------------------------------------------
-- Realtime: solo disponibilidades (sus filas no tienen datos privados)
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.disponibilidades;
```

- [ ] **Paso 5: Aplicar y correr los tests**

```bash
pnpm db:reset
pnpm db:test
```

Esperado: `01_esquema_test.sql` (21) y `02_rls_test.sql` (53) en verde, "All tests successful".

- [ ] **Paso 6: Commit**

```bash
git add supabase/migrations supabase/tests
git commit -m "feat: agregar políticas RLS, permisos y protección de columnas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 9: Funciones RPC (invitaciones y guardias públicas)

**Archivos:**
- Crear: `supabase/migrations/<timestamp>_funciones_rpc.sql`
- Crear: `supabase/tests/03_invitaciones_test.sql`, `supabase/tests/04_turnos_publicos_test.sql`

**Interfaces:**
- Produce (RPC vía `supabase.rpc(...)`):
  - `crear_invitacion(p_conductor_id uuid) → text`: token en claro, se devuelve una sola vez. Solo admin.
  - `ver_invitacion(p_token text) → setof (conductor_id uuid, nombre text, foto_path text, localidad text)`. Roles `anon` y `authenticated`.
  - `reclamar_invitacion(p_token text) → uuid | null`: devuelve null si el token no es válido. Solo `authenticated`.
  - `turnos_publicos(p_localidad_slug text, p_desde date, p_hasta date) → setof (fecha date, franja franja_turno, conductor_id uuid, nombre text, telefono text, whatsapp text, slug text | null, foto_path text | null)`. Roles `anon` y `authenticated`. Rango máximo de 62 días.
- Errores: `42501` (sin permiso), `P0002` (conductor inexistente o ya reclamado), `54000` (demasiados intentos), `22023` (rango inválido).

- [ ] **Paso 1: Crear los archivos**

```bash
pnpm exec supabase migration new funciones_rpc
pnpm exec supabase test new 03_invitaciones
pnpm exec supabase test new 04_turnos_publicos
```

- [ ] **Paso 2: Escribir el test de invitaciones**

Reemplazar el contenido de `supabase/tests/03_invitaciones_test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-000000000001', 'uno@prueba.local'),
  ('30000000-0000-4000-8000-000000000002', 'dos@prueba.local'),
  ('30000000-0000-4000-8000-00000000000f', 'admin@prueba.local');

update public.perfiles set rol = 'admin' where id = '30000000-0000-4000-8000-00000000000f';

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.conductores (id, localidad_id, slug, nombre, telefono, estado, visible, origen) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'xavier', 'Xavier Invitado', '+5493476000001', 'activo', false, 'admin'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'yanina', 'Yanina Invitada', '+5493476000002', 'activo', false, 'admin');

-- Un usuario común no puede crear invitaciones
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.crear_invitacion('20000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'solo un admin crea invitaciones');

-- El admin crea la invitación de Xavier
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);
select lives_ok($$select set_config('prueba.token_x', public.crear_invitacion('20000000-0000-4000-8000-000000000001'), true)$$,
  'el admin crea una invitación');
select is((select count(*)::int from public.invitaciones where conductor_id = '20000000-0000-4000-8000-000000000001'), 1,
  'queda una invitación para Xavier');
select isnt((select token_hash from public.invitaciones where conductor_id = '20000000-0000-4000-8000-000000000001'),
  current_setting('prueba.token_x'), 'se guarda el hash, no el token');
select is(length(current_setting('prueba.token_x')), 43, 'el token es de 32 bytes en base64url sin padding');

-- Vista previa anónima
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select results_eq($$select nombre from public.ver_invitacion(current_setting('prueba.token_x'))$$,
  array['Xavier Invitado'], 'la vista previa muestra el nombre');
select is((select count(*)::int from public.ver_invitacion('token-falso')), 0, 'un token falso no muestra nada');
select throws_ok($$select public.reclamar_invitacion(current_setting('prueba.token_x'))$$,
  '42501', null, 'anon no puede reclamar');

-- El usuario uno reclama el perfil
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is(public.reclamar_invitacion(current_setting('prueba.token_x')), '20000000-0000-4000-8000-000000000001'::uuid,
  'el usuario reclama su perfil');

reset role;
select results_eq(
  $$select user_id::text || '/' || visible::text || '/' || (consentimiento_at is not null)::text
      from public.conductores where id = '20000000-0000-4000-8000-000000000001'$$,
  array['30000000-0000-4000-8000-000000000001/true/true'],
  'el perfil queda asignado, visible y con consentimiento');
select ok((select usado_at is not null from public.invitaciones where conductor_id = '20000000-0000-4000-8000-000000000001'),
  'la invitación queda usada');

-- El usuario dos intenta reusar el link
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is(public.reclamar_invitacion(current_setting('prueba.token_x')), null::uuid, 'un link usado no sirve de nuevo');

reset role;
select is((select count(*)::int from public.intentos_reclamo
            where user_id = '30000000-0000-4000-8000-000000000002' and not exitoso), 1,
  'el intento fallido queda registrado');

-- No se puede invitar a un perfil ya reclamado
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);
select throws_ok($$select public.crear_invitacion('20000000-0000-4000-8000-000000000001')$$,
  'P0002', null, 'no se invita a un perfil ya reclamado');

-- Generar una invitación nueva invalida la anterior
select lives_ok($$select set_config('prueba.token_y1', public.crear_invitacion('20000000-0000-4000-8000-000000000002'), true)$$,
  'primera invitación de Yanina');
select lives_ok($$select set_config('prueba.token_y2', public.crear_invitacion('20000000-0000-4000-8000-000000000002'), true)$$,
  'segunda invitación de Yanina');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.ver_invitacion(current_setting('prueba.token_y1'))), 0,
  'la invitación anterior queda invalidada');
select is((select count(*)::int from public.ver_invitacion(current_setting('prueba.token_y2'))), 1,
  'la invitación nueva es válida');

-- Vencimiento
reset role;
update public.invitaciones set expira_at = now() - interval '1 minute'
 where conductor_id = '20000000-0000-4000-8000-000000000002';
set local role anon;
select is((select count(*)::int from public.ver_invitacion(current_setting('prueba.token_y2'))), 0,
  'una invitación vencida no es válida');

-- Límite de intentos
reset role;
insert into public.intentos_reclamo (user_id, exitoso)
select '30000000-0000-4000-8000-000000000002', false from generate_series(1, 10);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select throws_ok($$select public.reclamar_invitacion('cualquier-token')$$,
  '54000', null, 'demasiados intentos bloquean el reclamo');

select * from finish();
rollback;
```

- [ ] **Paso 3: Escribir el test de guardias públicas**

Reemplazar el contenido de `supabase/tests/04_turnos_publicos_test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.conductores (id, localidad_id, slug, nombre, telefono, foto_path, estado, visible, origen, consentimiento_at) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'vera', 'Vera Visible', '+5493476000001', 'v/foto.webp', 'activo', true, 'admin', now()),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'omar', 'Omar Oculto', '+5493476000002', 'o/foto.webp', 'activo', false, 'admin', null),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'sara', 'Sara Suspendida', '+5493476000003', null, 'suspendido', true, 'admin', now());

insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id) values
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'dia', '20000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000001', '2026-12-01', 'noche', '20000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000001', '2026-12-02', 'dia', '20000000-0000-4000-8000-000000000003');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is((select count(*)::int from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02')), 2,
  'los suspendidos no aparecen en las guardias');
select results_eq($$select nombre from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['Vera Visible', 'Omar Oculto'], 'ordenado por fecha y franja');
select results_eq($$select coalesce(slug, '-') from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['vera', '-'], 'el slug solo se expone si el perfil es visible');
select results_eq($$select coalesce(foto_path, '-') from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02')$$,
  array['v/foto.webp', '-'], 'la foto solo se expone si el perfil es visible');
select results_eq(
  $$select telefono from public.turnos_publicos('pueblo-prueba', '2026-12-01', '2026-12-02') where franja = 'noche'$$,
  array['+5493476000002'], 'el teléfono del conductor de guardia siempre se muestra');
select throws_ok($$select fecha from public.turnos_publicos('pueblo-prueba', '2026-01-01', '2026-12-31')$$,
  '22023', null, 'el rango máximo es de 62 días');
select throws_ok($$select fecha from public.turnos_publicos('pueblo-prueba', '2026-12-02', '2026-12-01')$$,
  '22023', null, 'hasta no puede ser anterior a desde');
select is((select count(*)::int from public.turnos_publicos('otro-pueblo', '2026-12-01', '2026-12-02')), 0,
  'una localidad inexistente no devuelve turnos');
select results_eq($$select slug from public.conductores order by slug$$, array['vera'],
  'la función no abre la tabla conductores');

select * from finish();
rollback;
```

- [ ] **Paso 4: Correr los tests y confirmar que fallan**

```bash
pnpm exec supabase test db supabase/tests/03_invitaciones_test.sql supabase/tests/04_turnos_publicos_test.sql
```

Esperado: FAIL, "function public.crear_invitacion(unknown) does not exist" y similares.

- [ ] **Paso 5: Escribir la migración**

Reemplazar el contenido de `supabase/migrations/<timestamp>_funciones_rpc.sql`:

```sql
-- =====================================================================
-- transporte · Funciones RPC
-- Son endpoints intencionales: cada una declara sus GRANT EXECUTE.
-- (La revocación por defecto a PUBLIC está en la migración esquema_base.)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Guardias públicas: nombre y teléfono del conductor de turno aunque su
-- perfil no sea visible (esa información ya se publica oficialmente).
-- Spec 8.5.
-- ---------------------------------------------------------------------
create function public.turnos_publicos(p_localidad_slug text, p_desde date, p_hasta date)
returns table (
  fecha date,
  franja public.franja_turno,
  conductor_id uuid,
  nombre text,
  telefono text,
  whatsapp text,
  slug text,
  foto_path text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if p_hasta < p_desde or p_hasta - p_desde > 62 then
    raise exception 'Rango de fechas inválido (máximo 62 días)' using errcode = '22023';
  end if;

  return query
    select t.fecha,
           t.franja,
           c.id,
           c.nombre,
           c.telefono,
           c.whatsapp,
           case when c.estado = 'activo' and c.visible then c.slug end,
           case when c.estado = 'activo' and c.visible then c.foto_path end
      from public.turnos_guardia t
      join public.localidades l on l.id = t.localidad_id
      join public.conductores c on c.id = t.conductor_id
     where l.slug = p_localidad_slug
       and t.fecha between p_desde and p_hasta
       and c.estado <> 'suspendido'
     order by t.fecha, t.franja;
end;
$$;

revoke execute on function public.turnos_publicos(text, date, date) from public;
grant execute on function public.turnos_publicos(text, date, date) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Crear invitación (solo admin). Devuelve el token UNA sola vez;
-- en la base queda solo su hash. Spec 9.3.
-- ---------------------------------------------------------------------
create function public.crear_invitacion(p_conductor_id uuid)
returns text
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_token text;
begin
  if not (select private.es_admin()) then
    raise exception 'Solo un admin puede crear invitaciones' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.conductores c
    where c.id = p_conductor_id and c.user_id is null
  ) then
    raise exception 'El conductor no existe o ya tiene cuenta' using errcode = 'P0002';
  end if;

  -- Una invitación nueva invalida las anteriores sin usar.
  delete from public.invitaciones
   where conductor_id = p_conductor_id and usado_at is null;

  -- 32 bytes aleatorios en base64url sin padding (43 caracteres).
  v_token := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_');

  insert into public.invitaciones (conductor_id, token_hash, expira_at, creado_por)
  values (
    p_conductor_id,
    encode(extensions.digest(v_token, 'sha256'), 'hex'),
    now() + interval '7 days',
    (select auth.uid())
  );

  return v_token;
end;
$$;

revoke execute on function public.crear_invitacion(uuid) from public;
grant execute on function public.crear_invitacion(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Vista previa de una invitación ("¿Sos {nombre}?")
-- ---------------------------------------------------------------------
create function public.ver_invitacion(p_token text)
returns table (conductor_id uuid, nombre text, foto_path text, localidad text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.nombre, c.foto_path, l.nombre
    from public.invitaciones i
    join public.conductores c on c.id = i.conductor_id
    join public.localidades l on l.id = c.localidad_id
   where i.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
     and i.usado_at is null
     and i.expira_at > now()
     and c.user_id is null
     and c.estado <> 'suspendido';
$$;

revoke execute on function public.ver_invitacion(text) from public;
grant execute on function public.ver_invitacion(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Reclamar invitación. Si el token no sirve devuelve null (no lanza
-- error) para que el intento fallido quede registrado. Spec 9.3.
-- ---------------------------------------------------------------------
create function public.reclamar_invitacion(p_token text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_invitacion public.invitaciones%rowtype;
  v_fallidos int;
begin
  if v_uid is null then
    raise exception 'Necesitás iniciar sesión' using errcode = '42501';
  end if;

  select count(*) into v_fallidos
    from public.intentos_reclamo
   where user_id = v_uid
     and not exitoso
     and creado_at > now() - interval '1 hour';

  if v_fallidos >= 10 then
    raise exception 'Demasiados intentos. Probá de nuevo en un rato.' using errcode = '54000';
  end if;

  select i.* into v_invitacion
    from public.invitaciones i
    join public.conductores c on c.id = i.conductor_id
   where i.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
     and i.usado_at is null
     and i.expira_at > now()
     and c.user_id is null
     and c.estado <> 'suspendido'
     for update of i;

  if not found or exists (select 1 from public.conductores where user_id = v_uid) then
    insert into public.intentos_reclamo (user_id, exitoso) values (v_uid, false);
    return null;
  end if;

  update public.conductores
     set user_id = v_uid,
         visible = true,
         consentimiento_at = now()
   where id = v_invitacion.conductor_id;

  update public.invitaciones set usado_at = now() where id = v_invitacion.id;

  insert into public.intentos_reclamo (user_id, exitoso) values (v_uid, true);

  return v_invitacion.conductor_id;
end;
$$;

revoke execute on function public.reclamar_invitacion(text) from public;
grant execute on function public.reclamar_invitacion(text) to authenticated;
```

- [ ] **Paso 6: Aplicar y correr todos los tests de base**

```bash
pnpm db:reset
pnpm db:test
```

Esperado: 01 (21), 02 (53), 03 (20) y 04 (9) en verde.

- [ ] **Paso 7: Commit**

```bash
git add supabase/migrations supabase/tests
git commit -m "feat: agregar funciones de invitaciones y guardias públicas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 10: Storage de fotos de conductores

**Archivos:**
- Crear: `supabase/migrations/<timestamp>_storage_fotos.sql`
- Crear: `supabase/tests/05_storage_test.sql`

**Interfaces:**
- Produce: el bucket público `fotos-conductores` (máx. 2 MB; webp, jpeg y png). Las rutas siguen el formato `{conductor_id}/{archivo}`. El plan 3 sube con upsert: hacen falta las políticas INSERT, SELECT y UPDATE, todas incluidas.

- [ ] **Paso 1: Crear los archivos**

```bash
pnpm exec supabase migration new storage_fotos
pnpm exec supabase test new 05_storage
```

- [ ] **Paso 2: Escribir el test**

Reemplazar el contenido de `supabase/tests/05_storage_test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

truncate public.localidades, public.servicios, public.intentos_reclamo cascade;

insert into auth.users (id, email) values ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local');

insert into public.localidades (id, slug, nombre, provincia) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.conductores (id, localidad_id, user_id, slug, nombre, telefono, estado, visible, origen, consentimiento_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana', '+5493476000001', 'activo', true, 'admin', now()),
  ('20000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000001', null, 'beto', 'Beto', '+5493476000002', 'activo', false, 'admin', null);

select results_eq(
  $$select public::text || '/' || file_size_limit::text from storage.buckets where id = 'fotos-conductores'$$,
  array['true/2097152'], 'el bucket de fotos es público y limita a 2 MB');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('fotos-conductores', '20000000-0000-4000-8000-00000000000a/foto.webp')$$,
  'Ana sube una foto a su carpeta');
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('fotos-conductores', '20000000-0000-4000-8000-00000000000b/foto.webp')$$,
  '42501', null, 'Ana no puede subir a la carpeta de otro conductor');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('fotos-conductores', '20000000-0000-4000-8000-00000000000a/otra.webp')$$,
  '42501', null, 'anon no puede subir fotos');

select * from finish();
rollback;
```

- [ ] **Paso 3: Correr el test y confirmar que falla**

```bash
pnpm exec supabase test db supabase/tests/05_storage_test.sql
```

Esperado: FAIL (el bucket no existe; el primer test devuelve 0 filas).

- [ ] **Paso 4: Escribir la migración**

Reemplazar el contenido de `supabase/migrations/<timestamp>_storage_fotos.sql`:

```sql
-- =====================================================================
-- transporte · Storage de fotos de conductores
-- Lectura pública (URL pública). Escritura: el conductor (no suspendido)
-- en su carpeta {conductor_id}/, o el admin.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-conductores', 'fotos-conductores', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "fotos-conductores: subir a la carpeta propia" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  );

create policy "fotos-conductores: ver la carpeta propia" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  );

create policy "fotos-conductores: reemplazar en la carpeta propia" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  )
  with check (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  );

create policy "fotos-conductores: borrar en la carpeta propia" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  );
```

- [ ] **Paso 5: Aplicar y correr todos los tests de base**

```bash
pnpm db:reset
pnpm db:test
```

Esperado: 01 a 05 en verde (107 tests en total).

- [ ] **Paso 6: Commit**

```bash
git add supabase/migrations supabase/tests
git commit -m "feat: agregar el bucket de fotos de conductores con sus políticas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 11: Datos ficticios, tipos generados y advisors

**Archivos:**
- Modificar: `supabase/seed.sql`
- Crear: `src/lib/supabase/database.types.ts` (generado)

**Interfaces:**
- Produce:
  - La localidad `totoras`, con id fijo `00000000-0000-4000-8000-000000000001`.
  - 9 conductores ficticios: 8 visibles y uno oculto (`ivan-molina`).
  - Guardias del mes actual y del siguiente, destinos, tarifas base y propias (una de 90 días, para probar el aviso de precio viejo), 3 viajes compartidos y 2 disponibles.
  - El tipo `Database` exportado por `@/lib/supabase/database.types`.

- [ ] **Paso 1: Escribir el seed**

Reemplazar el contenido de `supabase/seed.sql`:

```sql
-- =====================================================================
-- Datos FICTICIOS para desarrollo local.
-- Nunca cargar acá nombres ni teléfonos reales.
-- =====================================================================

insert into public.localidades (id, slug, nombre, provincia) values
  ('00000000-0000-4000-8000-000000000001', 'totoras', 'Totoras', 'Santa Fe');

insert into public.servicios (slug, nombre, icono) values
  ('dentro-del-pueblo', 'Dentro del pueblo', 'casa'),
  ('larga-distancia', 'Larga distancia', 'ruta'),
  ('aeropuerto', 'Aeropuerto', 'avion'),
  ('viajes-compartidos', 'Viajes compartidos', 'grupo'),
  ('mascotas', 'Acepta mascotas', 'mascota'),
  ('equipaje-grande', 'Equipaje grande', 'valija'),
  ('accesible', 'Accesible', 'accesible');

insert into public.destinos (localidad_id, nombre, orden) values
  ('00000000-0000-4000-8000-000000000001', 'Dentro del pueblo', 1),
  ('00000000-0000-4000-8000-000000000001', 'Rosario', 2),
  ('00000000-0000-4000-8000-000000000001', 'Aeropuerto de Rosario', 3),
  ('00000000-0000-4000-8000-000000000001', 'Cañada de Gómez', 4);

-- Tarifas base de la localidad
insert into public.tarifas (localidad_id, destino_id, conductor_id, precio)
select d.localidad_id, d.id, null, v.precio
  from public.destinos d
  join (values
    ('Dentro del pueblo', 3000),
    ('Rosario', 45000),
    ('Aeropuerto de Rosario', 55000),
    ('Cañada de Gómez', 20000)
  ) as v(nombre, precio) on v.nombre = d.nombre;

-- Conductores ficticios (8 visibles y 1 oculto sin consentimiento)
insert into public.conductores
  (id, localidad_id, slug, nombre, telefono, bio, vehiculo_marca, vehiculo_modelo, vehiculo_color, vehiculo_lugares, estado, visible, origen, consentimiento_at)
values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'ana-perez', 'Ana Pérez', '+5493476000101', 'Viajes en el pueblo y a Rosario.', 'Toyota', 'Etios', 'Gris', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'bruno-gomez', 'Bruno Gómez', '+5493476000102', 'Remis compartido a Rosario todos los días.', 'Chevrolet', 'Spin', 'Blanco', 6, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001', 'carla-diaz', 'Carla Díaz', '+5493476000103', null, 'Fiat', 'Cronos', 'Rojo', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000001', 'diego-ruiz', 'Diego Ruiz', '+5493476000104', 'Aeropuerto y larga distancia.', 'Volkswagen', 'Vento', 'Negro', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000001', 'elena-sosa', 'Elena Sosa', '+5493476000105', null, 'Renault', 'Logan', 'Azul', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000001', 'fabian-rossi', 'Fabián Rossi', '+5493476000106', 'Acepto mascotas.', 'Peugeot', '408', 'Gris', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000107', '00000000-0000-4000-8000-000000000001', 'gabriela-luna', 'Gabriela Luna', '+5493476000107', null, 'Ford', 'Focus', 'Blanco', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000108', '00000000-0000-4000-8000-000000000001', 'hernan-vega', 'Hernán Vega', '+5493476000108', null, 'Toyota', 'Corolla', 'Plata', 4, 'activo', true, 'admin', now()),
  ('00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000001', 'ivan-molina', 'Iván Molina', '+5493476000109', null, 'Fiat', 'Siena', 'Verde', 4, 'activo', false, 'admin', null);

-- Servicios: todos trabajan dentro del pueblo; algunos ofrecen más
insert into public.conductor_servicios (conductor_id, servicio_id)
select c.id, s.id
  from public.conductores c
  join public.servicios s on s.slug = 'dentro-del-pueblo';

insert into public.conductor_servicios (conductor_id, servicio_id)
select c.id, s.id
  from public.conductores c
  join public.servicios s on (c.slug, s.slug) in (
    ('ana-perez', 'larga-distancia'),
    ('bruno-gomez', 'viajes-compartidos'),
    ('bruno-gomez', 'larga-distancia'),
    ('diego-ruiz', 'aeropuerto'),
    ('diego-ruiz', 'larga-distancia'),
    ('fabian-rossi', 'mascotas'),
    ('gabriela-luna', 'equipaje-grande')
  );

-- Tarifas propias (una vieja, para probar el aviso de precio desactualizado)
insert into public.tarifas (localidad_id, destino_id, conductor_id, precio, actualizado_at)
select d.localidad_id, d.id, c.id, v.precio, now() - make_interval(days => v.dias)
  from (values
    ('ana-perez', 'Rosario', 48000, 10),
    ('bruno-gomez', 'Rosario', 42000, 90),
    ('diego-ruiz', 'Aeropuerto de Rosario', 52000, 5)
  ) as v(slug, destino, precio, dias)
  join public.conductores c on c.slug = v.slug
  join public.destinos d on d.nombre = v.destino and d.localidad_id = c.localidad_id;

-- Guardias: rotación sobre los 9 conductores, mes actual y siguiente
insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
select l.id, dia::date, f.franja, c.id
  from public.localidades l
  cross join generate_series(
    date_trunc('month', current_date)::date,
    (date_trunc('month', current_date) + interval '2 months' - interval '1 day')::date,
    interval '1 day'
  ) as dia
  cross join (values ('dia'::public.franja_turno, 0), ('noche'::public.franja_turno, 4)) as f(franja, desplazamiento)
  cross join lateral (
    select id from public.conductores
     where localidad_id = l.id
     order by slug
    offset ((extract(day from dia)::int + f.desplazamiento) % 9)
     limit 1
  ) as c
 where l.slug = 'totoras';

-- Viajes compartidos de Bruno: Totoras → Rosario, los próximos 3 días a las 07:00
insert into public.viajes_compartidos
  (localidad_id, conductor_id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona, punto_encuentro)
select c.localidad_id, c.id, 'Totoras', 'Rosario',
       ((current_date + n) + time '07:00') at time zone 'America/Argentina/Buenos_Aires',
       5, 5 - n, 12000, 'Plaza San Martín'
  from public.conductores c
  cross join generate_series(1, 3) as n
 where c.slug = 'bruno-gomez';

-- Disponibles ahora
insert into public.disponibilidades (conductor_id, localidad_id, hasta)
select c.id, c.localidad_id, now() + v.duracion
  from (values ('ana-perez', interval '3 hours'), ('elena-sosa', interval '1 hour')) as v(slug, duracion)
  join public.conductores c on c.slug = v.slug;
```

- [ ] **Paso 2: Aplicar y verificar el seed**

```bash
pnpm db:reset
pnpm exec supabase db query "select (select count(*) from public.conductores) as conductores, (select count(*) from public.turnos_guardia) as turnos, (select count(*) from public.viajes_compartidos) as viajes"
```

Esperado: `conductores = 9`, `turnos` = 2 × (días del mes actual + días del mes siguiente), `viajes = 3`. Si `supabase db query` no existe en esta versión, usar `psql "$(pnpm exec supabase status -o env | grep '^DB_URL=' | cut -d'"' -f2)" -c "<consulta>"`.

- [ ] **Paso 3: Confirmar que los tests siguen en verde**

Los tests truncan las tablas dentro de su transacción, así que el seed no los afecta.

```bash
pnpm db:test
```

Esperado: 107 tests en verde.

- [ ] **Paso 4: Generar los tipos**

```bash
mkdir -p src/lib/supabase
pnpm db:types
head -5 src/lib/supabase/database.types.ts
```

Esperado: el archivo empieza con `export type Json =` y contiene `conductores`, `turnos_publicos` y `reclamar_invitacion`.

- [ ] **Paso 5: Correr los advisors de seguridad**

```bash
pnpm db:advisors
```

Esperado: ningún hallazgo de nivel WARN o ERROR. Es aceptable un INFO "RLS enabled, no policy" para `intentos_reclamo`, que está cerrada a propósito. Si aparece otro hallazgo, corregirlo en una migración nueva antes de seguir.

- [ ] **Paso 6: Commit**

```bash
git add supabase/seed.sql src/lib/supabase/database.types.ts
git commit -m "feat: cargar datos ficticios y generar tipos de la base

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 12: Variables de entorno y clientes de Supabase

**Archivos:**
- Crear: `src/lib/env.ts`, `src/lib/env.test.ts`
- Crear: `src/lib/supabase/publico.ts`, `src/lib/supabase/servidor.ts`, `src/lib/supabase/navegador.ts`

**Interfaces:**
- Consume: `Database` de `@/lib/supabase/database.types`.
- Produce:
  - `leerEnvPublico(fuente: Record<string, string | undefined>): EnvPublico` y `envPublico(): EnvPublico` (`@/lib/env`).
  - `crearClientePublico()`: sin cookies; para lecturas públicas cacheables dentro de `'use cache'`. Solo servidor.
  - `crearClienteServidor()`: async; con la sesión de las cookies; para `/panel`, `/admin` y las Server Actions. Solo servidor.
  - `crearClienteNavegador()`: para Realtime y el login en el cliente.

- [ ] **Paso 1: Instalar dependencias**

```bash
pnpm add -E @supabase/supabase-js@2.119.2 @supabase/ssr@0.12.7 zod@4.6.7 server-only@0.0.1
```

- [ ] **Paso 2: Escribir el test de entorno**

Crear `src/lib/env.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { leerEnvPublico } from './env'

const valido = {
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ABCDEFGHIJKLMNOPQRSTUV',
}

describe('leerEnvPublico', () => {
  it('acepta variables válidas', () => {
    expect(leerEnvPublico(valido)).toEqual(valido)
  })

  it('falla nombrando la variable faltante', () => {
    expect(() => leerEnvPublico({ ...valido, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined })).toThrow(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    )
  })

  it('falla si la URL no es válida', () => {
    expect(() => leerEnvPublico({ ...valido, NEXT_PUBLIC_SUPABASE_URL: 'no-es-url' })).toThrow('NEXT_PUBLIC_SUPABASE_URL')
  })
})
```

- [ ] **Paso 3: Correr el test y confirmar que falla**

Run: `pnpm test src/lib/env.test.ts`
Esperado: FAIL, "Failed to resolve import './env'".

- [ ] **Paso 4: Implementar el entorno**

Crear `src/lib/env.ts`:

```ts
import { z } from 'zod'

const esquemaEnvPublico = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
})

export type EnvPublico = z.infer<typeof esquemaEnvPublico>

export function leerEnvPublico(fuente: Record<string, string | undefined>): EnvPublico {
  const resultado = esquemaEnvPublico.safeParse(fuente)
  if (!resultado.success) {
    const variables = resultado.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new Error(`Variables de entorno inválidas o faltantes: ${variables}`)
  }
  return resultado.data
}

/**
 * Se lee de forma diferida (no al importar) para no romper el build si faltan variables.
 * Los accesos a process.env.NEXT_PUBLIC_* deben ser literales para que Next los incruste en el cliente.
 */
export function envPublico(): EnvPublico {
  return leerEnvPublico({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  })
}
```

- [ ] **Paso 5: Correr el test**

Run: `pnpm test src/lib/env.test.ts`
Esperado: PASS (3 tests).

- [ ] **Paso 6: Crear los clientes**

Crear `src/lib/supabase/publico.ts`:

```ts
import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { envPublico } from '@/lib/env'
import type { Database } from './database.types'

/**
 * Cliente SIN cookies ni sesión (rol anon, sujeto a RLS).
 * Para lecturas públicas cacheables (dentro de 'use cache'). Nunca usarlo para escribir.
 * Recordatorio: el rol anon tiene SELECT por columna en `conductores`; listar columnas, nunca `select('*')`.
 */
export function crearClientePublico() {
  const env = envPublico()
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
```

Crear `src/lib/supabase/servidor.ts`:

```ts
import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { envPublico } from '@/lib/env'
import type { Database } from './database.types'

/**
 * Cliente con la sesión del usuario (cookies). Para /panel, /admin y Server Actions.
 * No usar dentro de 'use cache': cookies() está prohibido ahí.
 * Para verificar al usuario en el servidor usar `auth.getClaims()`, nunca `getSession()`.
 */
export async function crearClienteServidor() {
  const env = envPublico()
  const almacenCookies = await cookies()
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return almacenCookies.getAll()
      },
      setAll(cookiesParaGuardar) {
        try {
          for (const { name, value, options } of cookiesParaGuardar) {
            almacenCookies.set(name, value, options)
          }
        } catch {
          // Llamado desde un Server Component: no se pueden escribir cookies.
          // proxy.ts (plan 3) se encarga de refrescar la sesión.
        }
      },
    },
  })
}
```

Crear `src/lib/supabase/navegador.ts`:

```ts
import { createBrowserClient } from '@supabase/ssr'
import { envPublico } from '@/lib/env'
import type { Database } from './database.types'

/** Cliente del navegador: Realtime (disponibles ahora) y login con Google. */
export function crearClienteNavegador() {
  const env = envPublico()
  return createBrowserClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
}
```

- [ ] **Paso 7: Verificar tipos y lint**

```bash
pnpm typecheck && pnpm lint && pnpm test
```

Esperado: sin errores; todos los tests de Vitest en verde.

- [ ] **Paso 8: Commit**

```bash
git add package.json pnpm-lock.yaml src/lib/env.ts src/lib/env.test.ts src/lib/supabase
git commit -m "feat: validar variables de entorno y crear clientes de Supabase

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 13: Cabeceras de seguridad y smoke test E2E

**Archivos:**
- Crear: `src/lib/config/seguridad.ts`, `src/lib/config/seguridad.test.ts`
- Crear: `playwright.config.ts`, `e2e/smoke.spec.ts`
- Modificar: `next.config.ts`

**Interfaces:**
- Produce:
  - Tipos `Cabecera` y `OpcionesSeguridad`.
  - `construirCsp(opciones: OpcionesSeguridad): string`
  - `cabecerasSeguridad(opciones: OpcionesSeguridad): Cabecera[]`
  - El script `test:e2e`.

> **Decisión del usuario (2026-11-29, spec sección 12):** CSP estática con `script-src 'self' 'unsafe-inline'`, compatible con el caché de Next 16. No se usa nonce.

- [ ] **Paso 1: Escribir los tests de las cabeceras**

Crear `src/lib/config/seguridad.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { cabecerasSeguridad, construirCsp } from './seguridad'

describe('construirCsp', () => {
  it('en producción permite Supabase por HTTPS y WSS, sin unsafe-eval', () => {
    const csp = construirCsp({ supabaseUrl: 'https://abcd.supabase.co', desarrollo: false })
    expect(csp).toContain("connect-src 'self' https://abcd.supabase.co wss://abcd.supabase.co")
    expect(csp).toContain("img-src 'self' data: blob: https://abcd.supabase.co")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(csp).toContain("form-action 'self'")
    expect(csp).not.toContain('unsafe-eval')
  })

  it('con Supabase local usa ws:// para Realtime', () => {
    const csp = construirCsp({ supabaseUrl: 'http://127.0.0.1:54321', desarrollo: false })
    expect(csp).toContain("connect-src 'self' http://127.0.0.1:54321 ws://127.0.0.1:54321")
  })

  it('en desarrollo agrega unsafe-eval (lo necesita React en modo dev)', () => {
    const csp = construirCsp({ supabaseUrl: 'http://127.0.0.1:54321', desarrollo: true })
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'")
  })
})

describe('cabecerasSeguridad', () => {
  it('incluye todas las cabeceras requeridas', () => {
    const claves = cabecerasSeguridad({ supabaseUrl: 'https://abcd.supabase.co', desarrollo: false }).map((c) => c.key)
    expect(claves).toEqual([
      'Content-Security-Policy',
      'Strict-Transport-Security',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Permissions-Policy',
    ])
  })
})
```

- [ ] **Paso 2: Correr los tests y confirmar que fallan**

Run: `pnpm test src/lib/config/seguridad.test.ts`
Esperado: FAIL, "Failed to resolve import './seguridad'".

- [ ] **Paso 3: Implementar**

Crear `src/lib/config/seguridad.ts` (sin alias `@/`, porque lo importa `next.config.ts`):

```ts
export type Cabecera = { key: string; value: string }
export type OpcionesSeguridad = { supabaseUrl: string; desarrollo: boolean }

/**
 * CSP estática, compatible con el caché de Next 16 (cacheComponents/PPR).
 * Next genera scripts inline, por eso hace falta 'unsafe-inline' en script-src.
 * La CSP con nonce exigiría renderizar todo de forma dinámica (ver spec, sección 12).
 */
export function construirCsp({ supabaseUrl, desarrollo }: OpcionesSeguridad): string {
  const supabase = new URL(supabaseUrl)
  const protocoloRealtime = supabase.protocol === 'https:' ? 'wss:' : 'ws:'
  const origenRealtime = `${protocoloRealtime}//${supabase.host}`

  const directivas: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'", ...(desarrollo ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', supabase.origin],
    'font-src': ["'self'"],
    'connect-src': ["'self'", supabase.origin, origenRealtime],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  }

  return Object.entries(directivas)
    .map(([directiva, valores]) => `${directiva} ${valores.join(' ')}`)
    .join('; ')
}

export function cabecerasSeguridad(opciones: OpcionesSeguridad): Cabecera[] {
  return [
    { key: 'Content-Security-Policy', value: construirCsp(opciones) },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  ]
}
```

- [ ] **Paso 4: Correr los tests**

Run: `pnpm test src/lib/config/seguridad.test.ts`
Esperado: PASS (4 tests).

- [ ] **Paso 5: Aplicar las cabeceras en Next**

En `next.config.ts`, conservar las claves que generó el scaffold (`cacheComponents`, `partialPrefetching`, `turbopack`) y agregar `poweredByHeader` y `headers`. El archivo completo queda así (la regla de `turbopack` es la que generó el scaffold):

```ts
import type { NextConfig } from 'next'
import { cabecerasSeguridad } from './src/lib/config/seguridad'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: cabecerasSeguridad({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321',
          desarrollo: process.env.NODE_ENV !== 'production',
        }),
      },
    ]
  },
}

export default nextConfig
```

- [ ] **Paso 6: Instalar y configurar Playwright**

```bash
pnpm add -D -E @playwright/test@1.65.1
pnpm exec playwright install chromium
pnpm pkg set scripts.test:e2e="playwright test"
```

Crear `playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test'

const PUERTO = 3100
const baseURL = `http://localhost:${PUERTO}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL, trace: 'on-first-retry' },
  // Mobile first: los E2E corren en un celular emulado.
  projects: [{ name: 'movil', use: { ...devices['Pixel 7'] } }],
  webServer: {
    // Se prueba contra el build de producción, como recomienda la guía de Next.
    command: `pnpm build && pnpm start --port ${PUERTO}`,
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
  },
})
```

- [ ] **Paso 7: Escribir el smoke test**

Crear `e2e/smoke.spec.ts`:

```ts
import { expect, test } from '@playwright/test'

test('la portada responde con las cabeceras de seguridad', async ({ page }) => {
  const respuesta = await page.goto('/')
  expect(respuesta).not.toBeNull()
  expect(respuesta?.status()).toBe(200)

  const cabeceras = respuesta?.headers() ?? {}
  expect(cabeceras['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(cabeceras['content-security-policy']).toContain("object-src 'none'")
  expect(cabeceras['x-content-type-options']).toBe('nosniff')
  expect(cabeceras['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(cabeceras['x-powered-by']).toBeUndefined()
})

test('la CSP no bloquea los scripts de Next', async ({ page }) => {
  const violaciones: string[] = []
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' && mensaje.text().includes('Content Security Policy')) {
      violaciones.push(mensaje.text())
    }
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForLoadState('networkidle')

  expect(violaciones).toEqual([])
})
```

- [ ] **Paso 8: Correr el E2E**

```bash
pnpm test:e2e
```

Esperado: 2 tests en verde en el proyecto `movil`.

- [ ] **Paso 9: Commit**

```bash
git add next.config.ts playwright.config.ts e2e src/lib/config/seguridad.ts src/lib/config/seguridad.test.ts package.json pnpm-lock.yaml
git commit -m "feat: agregar cabeceras de seguridad y smoke test E2E en celular

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 14: Verificación final del plan 1

**Archivos:** ninguno nuevo.

- [ ] **Paso 1: Correr todo desde cero**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm db:reset
pnpm db:test
pnpm db:advisors
pnpm test:e2e
git status --short
```

Esperado:
- `lint` y `typecheck` terminan sin errores.
- Vitest: 98 tests en verde.
- pgTAP: 107 tests en verde.
- Advisors sin hallazgos WARN ni ERROR.
- Playwright: 2 tests en verde.
- `git status` vacío.

- [ ] **Paso 2: Revisar contra la spec**

Confirmar que estas secciones de la spec tienen implementación y tests:
- 7: modelo de datos.
- 8.1 a 8.6: reglas de negocio. La lógica pura está lista; la UI llega en los planes 2 a 4.
- 9.2 y 9.3: permisos e invitaciones.
- 12: cabeceras de seguridad.

Anotar cualquier desvío en la sección "Notas para el plan 2" de abajo y commitearlo.

## Notas para el plan 2

- Las lecturas anónimas de `conductores` deben listar las columnas públicas (ver la tarea 8). Conviene definirlas una vez en `src/lib/datos/columnas.ts`.
- `turnos_publicos()` cubre la pantalla de guardias, y `turnoActual()` junto con `rangoTurno()` cubren "De guardia ahora".
- Realtime se suscribe a `disponibilidades` con `filter: 'localidad_id=eq.<uuid>'`. El evento DELETE no pasa por RLS y solo trae la clave primaria (`conductor_id`).
- **Caché:**
  - Usar `'use cache'` + `cacheTag` + `cacheLife` con el cliente público.
  - `revalidateTag(tag, 'max')` requiere dos argumentos en Next 16.
  - En las Server Actions, `updateTag(tag)` da lectura de lo propio recién escrito.
- **View Transitions:**
  - `<ViewTransition>` es estable en React 19.3, sin flag de Next.
  - `<Link transitionTypes={['nav-forward']}>` para la dirección de la navegación.
  - El `<ViewTransition>` de página va en `page.tsx`, no en `layout.tsx`.
- **Vitest con componentes:** agregar `@vitejs/plugin-react` y `jsdom`. Los Server Components async se prueban con E2E.
- **Fecha actual:** antes de `new Date()` fuera de un caché, llamar a `io()` de `next/cache`, dentro de `<Suspense>`.

## Agregado durante la ejecución: endurecimiento de permisos

La revisión de seguridad de las tareas 6 a 11 encontró que Supabase otorga por defecto `TRUNCATE`, `REFERENCES`, `TRIGGER` y `MAINTAIN` a `anon`, `authenticated` y `service_role` en las tablas nuevas de `public`, aunque `auto_expose_new_tables` esté en `false`. `TRUNCATE` ignora RLS. Se corrigió con la migración `*_endurecer_permisos.sql` y el test `06_permisos_test.sql` (6 tests; 113 en total). También se revocó el uso de secuencias de `public` a `anon` y `authenticated`.

Pendientes anotados para planes siguientes:
- **Performance:** los advisors marcan `multiple_permissive_policies` (WARN) y FKs compuestas sin índice propio (INFO). Con el volumen del MVP no impactan. Revisar en el plan 5 con datos reales.
- **Tipos generados:** `reclamar_invitacion` y los campos `slug` y `foto_path` de `turnos_publicos` pueden ser `null` aunque el tipo diga `string`. Manejarlo en los planes 2 y 3.
- **Autoregistro (plan 3):** el slug lo genera el servidor (`slugify` + `slugUnico`), no el usuario.
- **Despliegue (plan 5):** el build debe fallar si falta `NEXT_PUBLIC_SUPABASE_URL`. Si no, la CSP apunta a localhost y bloquea Supabase.

## Cambio de rumbo (2026-11-29): Supabase solo en la nube

El usuario decidió no usar más Supabase local ni Docker. El plan 1 se verificó en local, pero desde ahora se trabaja contra un proyecto de **desarrollo en la nube** (sa-east-1). **Primeras tareas del plan 2:**

1. **El usuario** crea la cuenta y el proyecto de desarrollo en Supabase (región São Paulo) y se loguea en la CLI con un token con permisos acotados (o `supabase login`).
2. `supabase link` al proyecto de desarrollo. Aplicar las 5 migraciones con `db push --remote`. Cargar `seed.sql` solo en desarrollo.
3. **Runner de pgTAP sin Docker:** `supabase test db` usa un contenedor de pg_prove y psql no está instalado. Por ejemplo, un script de Node con `pg` que ejecute cada `supabase/tests/*.sql` y falle ante cualquier `not ok`. Correrlo **solo** contra desarrollo.
4. Reescribir los scripts `db:*` (quitar `db:start`, `db:stop` y `db:reset` local; usar `--remote` en types, advisors y push) y `env:local` (tomar URL y publishable key del proyecto en la nube).
5. Configurar en el dashboard los equivalentes de `supabase/config.jsonc`: tablas no expuestas por defecto, `site_url`, URLs de redirect, anonymous sign-ins deshabilitado y Google OAuth (plan 3). Verificar con los advisors remotos y el test `06_permisos`, porque los permisos por defecto del proyecto hospedado pueden diferir del local.

**Tests E2E:** se borraron los navegadores de Playwright de la Mac. Los E2E corren solo en GitHub Actions, así que el workflow de CI se adelanta del plan 5 al comienzo del plan 2.
