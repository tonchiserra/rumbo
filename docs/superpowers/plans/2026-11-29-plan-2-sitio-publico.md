# Plan 2: Sitio público (implementación)

> **Historical record (executed).** This plan was written and executed with Spanish identifiers. On 2026-11-29 the codebase was translated to English: see `docs/glossary.md` for the current names. The code blocks below show the original Spanish names; the source of truth is the code.

> **Para agentes:** ejecutar tarea por tarea, en orden. Cada tarea termina con un commit y deja el proyecto funcionando. Los pasos usan checkboxes (`- [ ]`) para seguir el avance. Antes de escribir código de Next.js, leer la guía correspondiente en `node_modules/next/dist/docs/` (lo indica `AGENTS.md`). Antes de tocar SQL, cargar las skills `supabase` y `supabase-postgres-best-practices`. Antes de tocar animaciones, cargar `vercel-react-view-transitions`.

**Objetivo:** el sitio público de la localidad, mobile first y contra Supabase en la nube:
- inicio con "De guardia ahora", "Disponibles ahora" en tiempo real y próximos viajes;
- calendario de guardias, directorio de conductores, perfil, viajes compartidos y tarifas;
- contacto por llamada y WhatsApp con mensajes armados;
- base de View Transitions y app instalable;
- y, antes que nada, la base de datos de desarrollo en la nube con su runner de pgTAP y el CI con los E2E.

**Arquitectura:**
- Páginas en Server Components bajo `src/app/[localidad]/`. Leen con el cliente público (sin cookies) dentro de `'use cache'`, con tags por localidad y entidad (`src/lib/datos/`).
- Con `partialPrefetching`, `params` y `searchParams` se leen dentro de `<Suspense>`.
- Lo que depende de la hora del turno se calcula en cada request (`ahoraEnServidor()`, dentro de `<Suspense>`) sobre datos cacheados. Lo que cuenta días usa una hora de referencia cacheada por hora (`horaDeReferencia()`), así el perfil y las tarifas siguen estáticos.
- El navegador solo carga JavaScript para lo interactivo: navegación inferior, disponibles en tiempo real (Realtime de Supabase), próximas guardias y el selector de lugares de un viaje.
- La lógica sin I/O sigue en `src/lib/dominio/` como funciones puras con tests de Vitest.

**Stack (versiones verificadas el 2026-11-29):**
- Lo del plan 1: next 16.4.6, react 19.3, typescript 6.0.3, supabase CLI 3.4.0, @supabase/supabase-js 2.119.2, @supabase/ssr 0.12.7, vitest 5.1.2, @playwright/test 1.65.1, pnpm 11, Node ≥ 22.13.
- Nuevo: pg 8.23.1 (solo scripts), @axe-core/playwright 4.14.1.
- GitHub Actions: actions/checkout v7.0.1, actions/setup-node v7.1.0, pnpm/action-setup v6.1.1, actions/upload-artifact v7.0.2 (fijadas por SHA).

**Spec:** `docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md`
**Plan anterior:** `docs/superpowers/plans/2026-11-29-plan-1-fundaciones.md` (ver sus "Notas para el plan 2" y "Cambio de rumbo").

## Hoja de ruta de planes

| Plan | Contenido | Estado |
|---|---|---|
| 1. Fundaciones | Herramientas, base de datos con RLS y pgTAP, dominio, clientes de Supabase, cabeceras | **Completado (2026-11-29)** |
| **2. Sitio público** | Este documento | **Completed (2026-11-29):** cloud dev DB, public repo with CI green (208 Vitest, 125 pgTAP, 23 E2E). PR #1 |
| — Etapa `/design` | Identidad visual, tokens definitivos, sistema de movimiento | Después de este plan |
| 3. Login y panel del conductor | Google OAuth, `proxy.ts`, registro, reclamar invitación, panel, foto | Después de `/design` |
| 4. Admin | Conductores, invitaciones, grilla de guardias, destinos y tarifa base | Después del plan 3 |
| 5. Despliegue y calidad | Vercel (`gru1`), Supabase producción, Lighthouse CI, keep-alive, Dependabot, CSP definitiva | Al final |

## Restricciones globales

Aplican a todas las tareas (además de las del plan 1, que siguen vigentes):

- **Idioma:** identificadores de dominio, texto de la UI y commits en español rioplatense ("Reservás", "Probá", "Mirá"). Commits con Conventional Commits.
- **Versiones fijas:** siempre `pnpm add -E`. TypeScript fijo en `6.0.3`.
- **Supabase solo en la nube:** nunca Supabase local ni Docker. Los scripts de base (`pnpm db:*`) hablan **solo** con el proyecto de desarrollo y se niegan a correr contra otro. Producción nunca recibe seed ni tests pgTAP.
- **Secretos:** la contraseña de la base vive en `.env.db` (no se commitea, Next no lo carga). La clave secreta de Supabase nunca se usa. La app solo conoce la URL y la clave publicable.
- **E2E solo en CI:** en la Mac no hay navegadores a propósito. No correr `playwright install` localmente. Cada tarea se verifica en local con `lint`, `typecheck`, Vitest y un `pnpm build` + `curl`, y los E2E con `git push` + `gh pr checks --watch`.
- **Lecturas anónimas de `conductores`:** listan columnas (`src/lib/datos/columnas.ts`), nunca `select('*')`.
- **Caché:** `'use cache'` solo con `crearClientePublico()`. `notFound()` nunca dentro de `'use cache'`: la lectura devuelve `null` y la página decide. Los tags salen de `tags.*` (`src/lib/datos/tags.ts`) y usan el **id** de la localidad.
- **Next 16.4.6 con Cache Components:** `params`/`searchParams` dentro de `<Suspense>`; `generateStaticParams` nunca devuelve `[]`; no existen `dynamicParams` ni `runtime`; no usar `export const instant = false` para tapar errores de prerender.
- **Lint de React (`eslint-plugin-react-hooks` 7):** no leer la hora (`Date.now()`, `new Date()` sin argumentos) durante el render de un componente de cliente, y no llamar a `setState` sincrónicamente en el cuerpo de un efecto (sí desde callbacks y temporizadores).
- **Datos:** solo ficticios en desarrollo.
- **Estilos:** tokens **provisorios** (`bg-fondo`, `text-texto`, `acento`) hasta `/design`. No invertir en estilo definitivo; sí en estructura, accesibilidad y estados.
- **Animaciones:** solo `transform` y `opacity`, de 150 a 300 ms, `prefers-reduced-motion` las apaga, nada bloquea la interacción.
- **Accesibilidad:** WCAG 2.2 AA verificado con axe. Objetivos táctiles de al menos 44 px (`h-11`). Cada `<section>` con su `aria-labelledby`.

## Decisiones de este plan

1. **Turno actual por request.** `cacheLife` revalida en segundo plano, así que un caché que "vence en el cambio de turno" mostraría el turno anterior a la primera visita. El turno se calcula en cada request sobre turnos cacheados (tarea 6 actualiza la sección 5 de la spec).
2. **Realtime filtra los DELETE.** `disponibilidades` pasa a `REPLICA IDENTITY FULL` (tarea 7). Sin eso, apagar la disponibilidad no llega al navegador con el filtro por localidad.
3. **Fotos sin optimizador de imágenes.** `next/image` con `unoptimized`: las fotos ya se suben reducidas (spec 12) y así no se consume la cuota de optimización de Vercel Hobby.
4. **Guardias como agenda.** En el celular se lee mejor un renglón por día que una grilla de 7 columnas.
5. **Títulos fijos por página.** `generateMetadata` con `params` volvería dinámicas páginas que hoy son estáticas (el perfil). Se revisa en `/design` o en el plan 5.
6. **404 dentro de `<Suspense>`.** Las páginas llaman a `notFound()` dentro de `<Suspense>`. Cuando Next resuelve antes de empezar a transmitir, responde 404 (pasa con lecturas ya cacheadas). Si la respuesta ya empezó a transmitirse, el estado queda en **200**, con `<meta name="robots" content="noindex">` y la página de "no encontrado". Medido con `next start`: `/otra` da 200 en la primera visita (caché vacío) y 404 después; `/otra/conductores` da 200 siempre, porque lee `searchParams`. Es el comportamiento documentado de Next 16. El usuario ve lo correcto y los buscadores no indexan esa URL; por eso ningún E2E mira el código de estado.
7. **pgTAP sin Docker.** Runner propio con `pg` (`scripts/pgtap.mjs`) que exige que cada archivo de test esté envuelto en `begin; … rollback;`.

## Antes de empezar

```bash
cd /Users/tonchi/Desktop/Projects/transporte
df -h / | tail -1
git switch main && git switch -c plan-2/sitio-publico
git add docs/superpowers/plans/2026-11-29-plan-2-sitio-publico.md
git commit -m "docs: agregar el plan 2 (sitio público)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- Revisar que queden al menos 10 GB libres: cada `pnpm build` ocupa espacio en `.next/`.
- Desde la tarea 3, cada tarea termina con `git push` a `plan-2/sitio-publico`. **Pedirle al usuario, una vez al empezar, autorización para pushear a esa rama** (crear el repo y cargar secretos se confirman aparte, en la tarea 3).

## Estructura de archivos al terminar este plan

Solo lo nuevo o modificado respecto del plan 1:

```
.github/workflows/ci.yml          (lint, tipos, Vitest, pgTAP, Playwright)
.env.db.example                   (conexión a la base de desarrollo, para scripts)
scripts/
  lib/destino-desarrollo.mjs (+test)  (valida que el destino sea desarrollo)
  lib/tap.mjs (+test)                 (analiza la salida de pgTAP)
  lib/claves.mjs (+test)              (elige la clave publicable)
  lib/conexion.mjs                    (pg con verificación de certificado)
  supabase-desarrollo.mjs             (la CLI, siempre contra desarrollo)
  pgtap.mjs                           (runner de pgTAP sin Docker)
  sembrar.mjs                         (vuelve a cargar los datos ficticios)
  generar-env-local.mjs               (reemplaza a supabase-env-local.mjs)
  e2e-disponibilidad.mjs              (solo para E2E)
supabase/
  certificados/prod-ca-2021.crt, LEEME.md
  migrations/<ts>_realtime_disponibilidades.sql
  tests/07_realtime_test.sql
  seed.sql                            (re-ejecutable)
src/
  app/
    layout.tsx, not-found.tsx, global-error.tsx, manifest.ts, apple-icon.tsx
    icono-192.png/route.ts, icono-512.png/route.ts
    [localidad]/
      layout.tsx, page.tsx, not-found.tsx, error.tsx
      guardia-ahora.tsx, disponibles.tsx, proximos-viajes.tsx
      guardias/page.tsx
      conductores/page.tsx
      conductores/[slug]/page.tsx
      viajes/page.tsx
      tarifas/page.tsx
  componentes/
    avatar-conductor.tsx, botones-contacto.tsx, esqueleto.tsx, estado-vacio.tsx,
    filtro-servicios.tsx, lista-tarifas.tsx, tarjeta-conductor.tsx, tarjeta-viaje.tsx,
    transicion-pagina.tsx,
    navegacion-localidad.tsx, disponibles-ahora.tsx, proximas-guardias.tsx,
    selector-reserva.tsx                (estos cuatro, de cliente)
  lib/
    tiempo.ts                         (ahoraEnServidor, horaDeReferencia)
    config/icono.tsx
    datos/                            (tipos, columnas, tags, mapeos, fotos y lecturas cacheadas)
    dominio/                          (+ navegacion, guardias, disponibles, directorio, calendario, viajes)
e2e/
  smoke.spec.ts, sitio-publico.spec.ts, tiempo-real.spec.ts, instalable.spec.ts, accesibilidad.spec.ts
```

---
### Tarea 1: Scripts de base de datos contra la nube

Reemplaza los scripts que apuntaban al stack local por scripts que **solo** hablan con el proyecto de desarrollo en la nube. Esta tarea no necesita el proyecto creado: todo lo que se agrega tiene tests unitarios. La conexión real se prueba en la tarea 2.

**Archivos:**
- Crear: `scripts/lib/destino-desarrollo.mjs` (+ `scripts/lib/destino-desarrollo.test.mjs`)
- Crear: `scripts/lib/tap.mjs` (+ `scripts/lib/tap.test.mjs`)
- Crear: `scripts/lib/claves.mjs` (+ `scripts/lib/claves.test.mjs`)
- Crear: `scripts/lib/conexion.mjs`
- Crear: `scripts/supabase-desarrollo.mjs`, `scripts/pgtap.mjs`, `scripts/sembrar.mjs`, `scripts/generar-env-local.mjs`
- Crear: `.env.db.example`, `supabase/certificados/LEEME.md`
- Borrar: `scripts/supabase-env-local.mjs`
- Modificar: `package.json` (scripts y `pg`), `vitest.config.mts`, `.gitignore`, `.env.example`, `supabase/seed.sql`, `CLAUDE.md`

**Interfaces:**
- Produce: `leerDestinoDesarrollo(env) → { ref, connectionString, password }`, `conectarDesarrollo() → Promise<pg.Client>`, `analizarTap(lineas) → { plan, pasaron, fallaron, diagnosticos, ok }`, `extraerLineasTap(resultados) → string[]`, `verificarAislamiento(sql) → string | null`, `elegirClavePublicable(datos) → string`.
- Produce los scripts `db:push`, `db:types`, `db:advisors`, `db:test`, `db:seed` y `env:local` que usan las tareas siguientes.

**Reglas de seguridad de esta tarea:**
- Los scripts leen la conexión de `.env.db` (no se commitea). Next.js **no** carga ese archivo, así que la contraseña de la base nunca llega a la app.
- Todo script se niega a correr si la URL no corresponde a `SUPABASE_REF_DESARROLLO`, o si coincide con `SUPABASE_REF_PRODUCCION`.
- La conexión verifica el certificado del servidor (`rejectUnauthorized: true`) con la CA raíz de Supabase. Nunca desactivar esa verificación.

- [ ] **Paso 1: Instalar `pg`**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm add -D -E pg@8.23.1
```

Esperado: `pg` aparece en `devDependencies` con versión exacta. Los scripts son `.mjs`, así que no hace falta `@types/pg`.

- [ ] **Paso 2: Incluir los tests de `scripts/` en Vitest**

En `vitest.config.mts`, reemplazar la línea `include`:

```ts
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
```

- [ ] **Paso 3: Escribir los tests del destino de desarrollo**

Crear `scripts/lib/destino-desarrollo.test.mjs`:

```js
import { describe, expect, it } from 'vitest'
import { leerDestinoDesarrollo } from './destino-desarrollo.mjs'

const REF = 'abcdefghijklmnopqrst'
const OTRO_REF = 'zyxwvutsrqponmlkjihg'
const POOLER = `postgresql://postgres.${REF}:clave%40segura@aws-1-sa-east-1.pooler.supabase.com:5432/postgres`

describe('leerDestinoDesarrollo', () => {
  it('acepta la URL del pooler de sesión del proyecto de desarrollo', () => {
    const destino = leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: POOLER })
    expect(destino.ref).toBe(REF)
    expect(destino.password).toBe('clave@segura')
    expect(destino.connectionString).toBe(POOLER)
  })

  it('acepta la conexión directa db.<ref>.supabase.co', () => {
    const directa = `postgresql://postgres:clave@db.${REF}.supabase.co:5432/postgres`
    expect(leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: directa }).ref).toBe(REF)
  })

  it('quita los parámetros ssl de la URL para que no pisen la verificación del certificado', () => {
    const conSsl = `${POOLER}?sslmode=require&application_name=x`
    const destino = leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: conSsl })
    expect(destino.connectionString).not.toContain('sslmode')
    expect(destino.connectionString).toContain('application_name=x')
  })

  it('falla si falta el ref o tiene un formato inválido', () => {
    expect(() => leerDestinoDesarrollo({ SUPABASE_DB_URL_DESARROLLO: POOLER })).toThrow(/SUPABASE_REF_DESARROLLO/)
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: 'corto', SUPABASE_DB_URL_DESARROLLO: POOLER })).toThrow(
      /SUPABASE_REF_DESARROLLO/,
    )
  })

  it('falla si falta la URL o no es de Postgres', () => {
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF })).toThrow(/SUPABASE_DB_URL_DESARROLLO/)
    expect(() =>
      leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: 'https://ejemplo.com' }),
    ).toThrow(/Postgres/)
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: 'no es url' })).toThrow(
      /URL válida/,
    )
  })

  it('falla si la URL apunta a otro proyecto', () => {
    const otra = POOLER.replace(REF, OTRO_REF)
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: otra })).toThrow(
      /no corresponde/,
    )
  })

  it('se niega a usar el proyecto de producción', () => {
    expect(() =>
      leerDestinoDesarrollo({
        SUPABASE_REF_DESARROLLO: REF,
        SUPABASE_DB_URL_DESARROLLO: POOLER,
        SUPABASE_REF_PRODUCCION: REF,
      }),
    ).toThrow(/producción/)
  })

  it('ignora SUPABASE_REF_PRODUCCION vacío', () => {
    expect(
      leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: POOLER, SUPABASE_REF_PRODUCCION: '' })
        .ref,
    ).toBe(REF)
  })

  it('falla si la URL no tiene contraseña', () => {
    const sinClave = `postgresql://postgres.${REF}@aws-1-sa-east-1.pooler.supabase.com:5432/postgres`
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: sinClave })).toThrow(
      /contraseña/,
    )
  })
})
```

- [ ] **Paso 4: Escribir los tests del analizador de TAP**

pgTAP devuelve cada resultado como texto: `1..N` (el plan), `ok N - descripción`, `not ok N - descripción` y diagnósticos que empiezan con `#`. Un valor puede traer varias líneas.

Crear `scripts/lib/tap.test.mjs`:

```js
import { describe, expect, it } from 'vitest'
import { analizarTap, extraerLineasTap, verificarAislamiento } from './tap.mjs'

describe('analizarTap', () => {
  it('da ok cuando pasan todos los tests del plan', () => {
    const resumen = analizarTap(['1..2', 'ok 1 - uno', 'ok 2 - dos'])
    expect(resumen).toEqual({ plan: 2, pasaron: 2, fallaron: [], diagnosticos: [], ok: true })
  })

  it('junta los tests que fallan con su número y descripción', () => {
    const resumen = analizarTap(['1..2', 'ok 1 - uno', 'not ok 2 - dos', '# Failed test 2: "dos"'])
    expect(resumen.ok).toBe(false)
    expect(resumen.fallaron).toEqual([{ numero: 2, descripcion: 'dos' }])
    expect(resumen.diagnosticos).toEqual(['# Failed test 2: "dos"'])
  })

  it('no da ok si corrieron menos tests que los planeados', () => {
    const resumen = analizarTap(['1..3', 'ok 1 - uno', 'ok 2 - dos', '# Looks like you planned 3 tests but ran 2'])
    expect(resumen.ok).toBe(false)
    expect(resumen.pasaron).toBe(2)
  })

  it('no da ok si no hay plan', () => {
    expect(analizarTap(['ok 1 - uno']).ok).toBe(false)
  })

  it('acepta tests sin descripción', () => {
    expect(analizarTap(['1..1', 'ok 1']).ok).toBe(true)
  })

  it('ignora líneas que no son TAP', () => {
    expect(analizarTap(['1..1', '{"role":"anon"}', 'ok 1 - uno']).ok).toBe(true)
  })
})

describe('extraerLineasTap', () => {
  it('toma los textos de todas las filas de todos los resultados y separa las líneas', () => {
    const resultados = [
      { rows: [] },
      { rows: [{ plan: '1..2' }] },
      { rows: [{ is: 'ok 1 - uno' }] },
      { rows: [{ set_config: '{"role":"anon"}' }] },
      { rows: [{ results_eq: 'not ok 2 - dos\n# Failed test 2' }] },
      { rows: [{ finish: '# Looks like you failed 1 test of 2' }] },
    ]
    expect(extraerLineasTap(resultados)).toEqual([
      '1..2',
      'ok 1 - uno',
      '{"role":"anon"}',
      'not ok 2 - dos',
      '# Failed test 2',
      '# Looks like you failed 1 test of 2',
    ])
  })

  it('acepta un único resultado (archivo con una sola sentencia)', () => {
    expect(extraerLineasTap({ rows: [{ plan: '1..0' }] })).toEqual(['1..0'])
  })

  it('ignora valores que no son texto', () => {
    expect(extraerLineasTap([{ rows: [{ n: 3, nada: null }] }])).toEqual([])
  })
})

describe('verificarAislamiento', () => {
  it('acepta un archivo que empieza con begin y termina con rollback', () => {
    expect(verificarAislamiento('begin;\nselect 1;\nrollback;\n')).toBeNull()
  })

  it('ignora comentarios y mayúsculas', () => {
    expect(verificarAislamiento('-- comentario\nBEGIN;\nselect 1;\nROLLBACK;')).toBeNull()
  })

  it('rechaza un archivo sin begin', () => {
    expect(verificarAislamiento('select 1;\nrollback;')).toMatch(/begin/)
  })

  it('rechaza un archivo sin rollback al final', () => {
    expect(verificarAislamiento('begin;\nselect 1;')).toMatch(/rollback/)
  })

  it('rechaza un archivo con commit', () => {
    expect(verificarAislamiento('begin;\ncommit;\nbegin;\nrollback;')).toMatch(/commit/)
  })
})
```

- [ ] **Paso 5: Escribir los tests de la clave publicable**

Crear `scripts/lib/claves.test.mjs`:

```js
import { describe, expect, it } from 'vitest'
import { elegirClavePublicable } from './claves.mjs'

describe('elegirClavePublicable', () => {
  it('devuelve la clave publicable de una lista', () => {
    const datos = [
      { name: 'anon', api_key: 'eyJhbGciOi.legacy', type: 'legacy' },
      { name: 'default', api_key: 'sb_publishable_abc123', type: 'publishable' },
      { name: 'default', api_key: 'sb_secret_••••', type: 'secret' },
    ]
    expect(elegirClavePublicable(datos)).toBe('sb_publishable_abc123')
  })

  it('acepta un objeto con la lista en "keys"', () => {
    expect(elegirClavePublicable({ keys: [{ api_key: 'sb_publishable_xyz' }] })).toBe('sb_publishable_xyz')
  })

  it('falla si no hay clave publicable', () => {
    expect(() => elegirClavePublicable([{ api_key: 'sb_secret_abc' }])).toThrow(/publicable/)
    expect(() => elegirClavePublicable('texto')).toThrow(/publicable/)
  })
})
```

- [ ] **Paso 6: Correr los tests y confirmar que fallan**

Correr: `pnpm test scripts/`
Esperado: FAIL, no se encuentran los módulos `./destino-desarrollo.mjs`, `./tap.mjs` y `./claves.mjs`.

- [ ] **Paso 7: Implementar el destino de desarrollo**

Crear `scripts/lib/destino-desarrollo.mjs`:

```js
// Valida que los scripts hablen SOLO con el proyecto de desarrollo en la nube.
// Producción nunca recibe seed ni tests pgTAP.

const FORMATO_REF = /^[a-z]{20}$/
const HOST_DIRECTO = /^db\.([a-z]{20})\.supabase\.co$/
const PARAMETROS_SSL = ['ssl', 'sslmode', 'sslrootcert', 'sslcert', 'sslkey']

/**
 * @param {Record<string, string | undefined>} env
 * @returns {{ ref: string, connectionString: string, password: string }}
 */
export function leerDestinoDesarrollo(env) {
  const ref = env.SUPABASE_REF_DESARROLLO
  if (!ref || !FORMATO_REF.test(ref)) {
    throw new Error('Falta SUPABASE_REF_DESARROLLO (20 letras minúsculas) en .env.db')
  }
  const refProduccion = env.SUPABASE_REF_PRODUCCION
  if (refProduccion && refProduccion === ref) {
    throw new Error('SUPABASE_REF_DESARROLLO no puede ser el proyecto de producción')
  }

  const crudo = env.SUPABASE_DB_URL_DESARROLLO
  if (!crudo) throw new Error('Falta SUPABASE_DB_URL_DESARROLLO en .env.db')
  if (refProduccion && crudo.includes(refProduccion)) {
    throw new Error('SUPABASE_DB_URL_DESARROLLO apunta al proyecto de producción')
  }

  let url
  try {
    url = new URL(crudo)
  } catch {
    throw new Error('SUPABASE_DB_URL_DESARROLLO no es una URL válida')
  }
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error('SUPABASE_DB_URL_DESARROLLO debe ser una URL de Postgres (postgresql://...)')
  }

  const usuario = decodeURIComponent(url.username)
  const refDeLaUrl = usuario.startsWith('postgres.')
    ? usuario.slice('postgres.'.length)
    : HOST_DIRECTO.exec(url.hostname)?.[1]
  if (refDeLaUrl !== ref) {
    throw new Error('SUPABASE_DB_URL_DESARROLLO no corresponde al proyecto SUPABASE_REF_DESARROLLO')
  }
  if (!url.password) throw new Error('SUPABASE_DB_URL_DESARROLLO no tiene contraseña')

  // Si la URL trae sslmode, pg lo usa en lugar del objeto `ssl` con la CA (y "require" no verifica nada).
  for (const parametro of PARAMETROS_SSL) url.searchParams.delete(parametro)

  return { ref, connectionString: url.toString(), password: decodeURIComponent(url.password) }
}
```

- [ ] **Paso 8: Implementar el analizador de TAP**

Crear `scripts/lib/tap.mjs`:

```js
// Lee la salida de pgTAP (texto TAP) que devuelven los SELECT de cada archivo de test.

const PLAN = /^1\.\.(\d+)$/
const PRUEBA = /^(not )?ok (\d+)(?: - (.*))?$/

/**
 * @param {string[]} lineas
 * @returns {{ plan: number | null, pasaron: number, fallaron: { numero: number, descripcion: string }[], diagnosticos: string[], ok: boolean }}
 */
export function analizarTap(lineas) {
  let plan = null
  let pasaron = 0
  const fallaron = []
  const diagnosticos = []

  for (const linea of lineas) {
    const coincidePlan = PLAN.exec(linea)
    if (coincidePlan) {
      plan = Number(coincidePlan[1])
      continue
    }
    const coincidePrueba = PRUEBA.exec(linea)
    if (coincidePrueba) {
      if (coincidePrueba[1]) {
        fallaron.push({ numero: Number(coincidePrueba[2]), descripcion: coincidePrueba[3] ?? '' })
      } else {
        pasaron++
      }
      continue
    }
    if (linea.startsWith('#')) diagnosticos.push(linea)
  }

  return { plan, pasaron, fallaron, diagnosticos, ok: plan !== null && fallaron.length === 0 && pasaron === plan }
}

/**
 * `pg` devuelve un arreglo de resultados si la consulta tiene varias sentencias, o uno solo si tiene una.
 * @param {{ rows: Record<string, unknown>[] } | { rows: Record<string, unknown>[] }[]} resultados
 * @returns {string[]}
 */
export function extraerLineasTap(resultados) {
  const lista = Array.isArray(resultados) ? resultados : [resultados]
  const lineas = []
  for (const resultado of lista) {
    for (const fila of resultado.rows ?? []) {
      for (const valor of Object.values(fila)) {
        if (typeof valor === 'string') lineas.push(...valor.split('\n'))
      }
    }
  }
  return lineas
}

/**
 * Los tests vacían tablas: solo se corren si están envueltos en una transacción que se revierte.
 * @param {string} sql
 * @returns {string | null} el problema encontrado, o null si el archivo es seguro
 */
export function verificarAislamiento(sql) {
  const limpio = sql.replace(/--.*$/gm, '').trim().toLowerCase()
  if (!limpio.startsWith('begin;')) return 'el archivo debe empezar con "begin;"'
  if (!limpio.endsWith('rollback;')) return 'el archivo debe terminar con "rollback;"'
  if (/\bcommit\b/.test(limpio)) return 'el archivo no puede tener "commit"'
  return null
}
```

- [ ] **Paso 9: Implementar la elección de la clave publicable**

Crear `scripts/lib/claves.mjs`:

```js
// La app solo usa la clave publicable. Nunca se escribe una clave secreta en ningún archivo.

/**
 * @param {unknown} datos salida JSON de `supabase projects api-keys`
 * @returns {string}
 */
export function elegirClavePublicable(datos) {
  const lista = Array.isArray(datos) ? datos : Array.isArray(datos?.keys) ? datos.keys : []
  const clave = lista
    .map((item) => item?.api_key)
    .find((valor) => typeof valor === 'string' && valor.startsWith('sb_publishable_'))
  if (!clave) throw new Error('No se encontró la clave publicable (sb_publishable_...) del proyecto')
  return clave
}
```

- [ ] **Paso 10: Correr los tests**

Correr: `pnpm test scripts/`
Esperado: PASS, 3 archivos y 26 tests.

- [ ] **Paso 11: Crear la conexión segura**

Crear `scripts/lib/conexion.mjs`:

```js
import { readFileSync } from 'node:fs'
import pg from 'pg'
import { leerDestinoDesarrollo } from './destino-desarrollo.mjs'

// CA raíz de Supabase (pública). Se descarga del dashboard: ver supabase/certificados/LEEME.md.
const CERTIFICADO = new URL('../../supabase/certificados/prod-ca-2021.crt', import.meta.url)

/** Abre una conexión a la base de DESARROLLO verificando el certificado del servidor. */
export async function conectarDesarrollo() {
  const { connectionString } = leerDestinoDesarrollo(process.env)
  const cliente = new pg.Client({
    connectionString,
    ssl: { ca: readFileSync(CERTIFICADO, 'utf8'), rejectUnauthorized: true },
    application_name: 'transporte-scripts',
  })
  await cliente.connect()
  return cliente
}
```

- [ ] **Paso 12: Crear el runner de pgTAP**

`supabase test db` necesita Docker (corre `pg_prove` en un contenedor), así que se reemplaza por este runner. Cada archivo corre en su propia conexión, dentro de su `begin; … rollback;`.

Crear `scripts/pgtap.mjs`:

```js
// Corre los tests pgTAP de supabase/tests contra la base de DESARROLLO en la nube.
// Uso: pnpm db:test [filtro...]   (ej.: pnpm db:test 02 04)
import { readdirSync, readFileSync } from 'node:fs'
import { conectarDesarrollo } from './lib/conexion.mjs'
import { analizarTap, extraerLineasTap, verificarAislamiento } from './lib/tap.mjs'

const DIRECTORIO = new URL('../supabase/tests/', import.meta.url)
const filtros = process.argv.slice(2)

const archivos = readdirSync(DIRECTORIO)
  .filter((archivo) => archivo.endsWith('_test.sql'))
  .filter((archivo) => filtros.length === 0 || filtros.some((filtro) => archivo.includes(filtro)))
  .sort()

if (archivos.length === 0) {
  console.error('No hay archivos de test que coincidan.')
  process.exit(1)
}

let totalPasaron = 0
let archivosConFallas = 0

for (const archivo of archivos) {
  const sql = readFileSync(new URL(archivo, DIRECTORIO), 'utf8')
  const problema = verificarAislamiento(sql)
  if (problema) {
    archivosConFallas++
    console.error(`✗ ${archivo}: ${problema}`)
    continue
  }

  const cliente = await conectarDesarrollo()
  try {
    const resumen = analizarTap(extraerLineasTap(await cliente.query(sql)))
    totalPasaron += resumen.pasaron
    if (resumen.ok) {
      console.log(`✓ ${archivo}: ${resumen.pasaron}/${resumen.plan}`)
    } else {
      archivosConFallas++
      console.error(`✗ ${archivo}: ${resumen.pasaron}/${resumen.plan ?? '?'}`)
      for (const falla of resumen.fallaron) console.error(`    not ok ${falla.numero} - ${falla.descripcion}`)
      for (const diagnostico of resumen.diagnosticos) console.error(`    ${diagnostico}`)
    }
  } catch (error) {
    archivosConFallas++
    console.error(`✗ ${archivo}: ${error instanceof Error ? error.message : String(error)}`)
    await cliente.query('rollback').catch(() => {})
  } finally {
    await cliente.end()
  }
}

console.log(`\n${totalPasaron} tests en verde, ${archivosConFallas} archivo(s) con fallas.`)
process.exit(archivosConFallas === 0 ? 0 : 1)
```

- [ ] **Paso 13: Crear el script de sembrado**

Crear `scripts/sembrar.mjs`:

```js
// Vuelve a cargar los datos FICTICIOS de supabase/seed.sql en la base de DESARROLLO.
// El seed vacía las tablas de datos y vuelve a insertar todo en una sola transacción.
import { readFileSync } from 'node:fs'
import { conectarDesarrollo } from './lib/conexion.mjs'

const sql = readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8')
const cliente = await conectarDesarrollo()
try {
  await cliente.query(sql)
  const { rows } = await cliente.query(
    `select (select count(*) from public.conductores)::int as conductores,
            (select count(*) from public.turnos_guardia)::int as turnos,
            (select count(*) from public.disponibilidades)::int as disponibles`,
  )
  const [conteo] = rows
  console.log(
    `Datos ficticios cargados: ${conteo.conductores} conductores, ${conteo.turnos} turnos, ${conteo.disponibles} disponibles.`,
  )
} catch (error) {
  await cliente.query('rollback').catch(() => {})
  console.error(`No se pudo sembrar: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
} finally {
  await cliente.end()
}
```

- [ ] **Paso 14: Hacer que el seed se pueda volver a correr**

En `supabase/seed.sql`, reemplazar el encabezado (las 4 primeras líneas de comentario) por:

```sql
-- =====================================================================
-- Datos FICTICIOS para el proyecto de DESARROLLO en la nube.
-- Nunca cargar acá nombres ni teléfonos reales. Nunca correrlo en producción.
-- Se carga con `pnpm db:seed`, que se puede repetir: primero vacía los datos.
-- =====================================================================

begin;

-- Vacía los datos anteriores. CASCADE alcanza a conductores, turnos, tarifas,
-- viajes, disponibilidades e invitaciones. No toca auth.users ni perfiles.
truncate public.localidades, public.servicios, public.intentos_reclamo cascade;
```

Las guardias del seed cubrían solo el mes actual y el siguiente. El día 1 antes de las 06:00, el turno vigente es la noche del último día del mes anterior y no estaba cargado, así que el E2E de "De guardia ahora" fallaría esas horas. Reemplazar el comentario `-- Guardias: rotación sobre los 9 conductores, mes actual y siguiente` y el bloque `cross join generate_series(...) as dia` que lo sigue por:

```sql
-- Guardias: rotación sobre los 9 conductores, desde una semana atrás hasta dos meses adelante
-- (cubre siempre el turno vigente, también el día 1 antes de las 06:00)
insert into public.turnos_guardia (localidad_id, fecha, franja, conductor_id)
select l.id, dia::date, f.franja, c.id
  from public.localidades l
  cross join generate_series(current_date - 7, current_date + 60, interval '1 day') as dia
```

(El resto del `insert`, desde `cross join (values ('dia'...` hasta `where l.slug = 'totoras';`, no cambia.)

Y agregar al final del archivo:

```sql

commit;
```

- [ ] **Paso 15: Crear el envoltorio de la CLI de Supabase**

Pasa siempre `--remote=<ref de desarrollo>` y la contraseña por `SUPABASE_DB_PASSWORD`, así ningún comando de la CLI puede ir a producción ni al stack local.

Crear `scripts/supabase-desarrollo.mjs`:

```js
// Corre la CLI de Supabase SIEMPRE contra el proyecto de DESARROLLO en la nube.
// Uso: node scripts/supabase-desarrollo.mjs <comando...> [--guardar-en <archivo>]
// --guardar-en escribe la salida estándar en el archivo solo si el comando termina bien.
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { leerDestinoDesarrollo } from './lib/destino-desarrollo.mjs'

const { ref, password } = leerDestinoDesarrollo(process.env)
const argumentos = process.argv.slice(2)

let archivoSalida = null
const indice = argumentos.indexOf('--guardar-en')
if (indice !== -1) {
  archivoSalida = argumentos[indice + 1]
  if (!archivoSalida) {
    console.error('Falta el archivo después de --guardar-en')
    process.exit(1)
  }
  argumentos.splice(indice, 2)
}

const resultado = spawnSync('pnpm', ['exec', 'supabase', ...argumentos, `--remote=${ref}`], {
  env: { ...process.env, SUPABASE_DB_PASSWORD: password },
  stdio: archivoSalida ? ['inherit', 'pipe', 'inherit'] : 'inherit',
  encoding: 'utf8',
  maxBuffer: 20 * 1024 * 1024,
})

if (resultado.status !== 0) process.exit(resultado.status ?? 1)
if (archivoSalida) {
  writeFileSync(archivoSalida, resultado.stdout)
  console.log(`Guardado en ${archivoSalida}`)
}
```

- [ ] **Paso 16: Crear el generador de `.env.local`**

Crear `scripts/generar-env-local.mjs`:

```js
// Genera .env.local con la URL y la clave PUBLICABLE del proyecto de desarrollo en la nube.
// Nunca escribe la clave secreta ni la contraseña de la base: la app no las usa.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { elegirClavePublicable } from './lib/claves.mjs'
import { leerDestinoDesarrollo } from './lib/destino-desarrollo.mjs'

const { ref } = leerDestinoDesarrollo(process.env)
const salida = execFileSync('pnpm', ['exec', 'supabase', 'projects', 'api-keys', `--remote=${ref}`, '-o', 'json'], {
  encoding: 'utf8',
})
const clave = elegirClavePublicable(JSON.parse(salida))

writeFileSync(
  '.env.local',
  [
    '# Generado por scripts/generar-env-local.mjs (proyecto de desarrollo). No commitear.',
    `NEXT_PUBLIC_SUPABASE_URL=https://${ref}.supabase.co`,
    `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${clave}`,
    '',
  ].join('\n'),
)
console.log('.env.local actualizado (proyecto de desarrollo)')
```

Borrar el script viejo:

```bash
git rm scripts/supabase-env-local.mjs
```

- [ ] **Paso 17: Reemplazar los scripts de `package.json`**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
# pnpm 11 no acepta ":" en la ruta con puntos de `pnpm pkg`: los nombres van entre corchetes.
pnpm pkg delete 'scripts["db:start"]' 'scripts["db:stop"]' 'scripts["db:reset"]'
pnpm pkg set 'scripts["db:push"]=node --env-file-if-exists=.env.db scripts/supabase-desarrollo.mjs db push'
pnpm pkg set 'scripts["db:types"]=node --env-file-if-exists=.env.db scripts/supabase-desarrollo.mjs gen types typescript --guardar-en src/lib/supabase/database.types.ts'
pnpm pkg set 'scripts["db:advisors"]=node --env-file-if-exists=.env.db scripts/supabase-desarrollo.mjs db advisors --type security --fail-on warn'
pnpm pkg set 'scripts["db:test"]=node --env-file-if-exists=.env.db scripts/pgtap.mjs'
pnpm pkg set 'scripts["db:seed"]=node --env-file-if-exists=.env.db scripts/sembrar.mjs'
pnpm pkg set 'scripts["env:local"]=node --env-file-if-exists=.env.db scripts/generar-env-local.mjs'
```

`--env-file-if-exists` (Node ≥ 22.9) no falla si `.env.db` no existe: en CI las variables llegan como secretos del entorno.

- [ ] **Paso 18: Archivos de ejemplo y `.gitignore`**

Crear `.env.db.example`:

```bash
# Copiar a .env.db (NO se commitea). Solo lo leen los scripts de base de datos.
# Next.js no carga este archivo: la contraseña de la base nunca llega a la app.

# Ref del proyecto de DESARROLLO (20 letras; aparece en la URL del dashboard).
SUPABASE_REF_DESARROLLO=

# Dashboard → Connect → "Session pooler" (puerto 5432). Copiar el host tal cual
# (aws-N-sa-east-1.pooler.supabase.com) y codificar la contraseña para URL.
SUPABASE_DB_URL_DESARROLLO=postgresql://postgres.<ref>:<contraseña>@<host-del-pooler>:5432/postgres

# Opcional: ref de PRODUCCIÓN. Si está, los scripts se niegan a usarlo.
SUPABASE_REF_PRODUCCION=
```

Reemplazar `.env.example` completo:

```bash
# Se genera con `pnpm env:local` (proyecto de desarrollo en la nube).
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

En `.gitignore`, debajo de `!.env.example`, agregar:

```gitignore
!.env.db.example
```

Crear `supabase/certificados/LEEME.md`:

```markdown
# Certificado de Supabase

`prod-ca-2021.crt` es la CA raíz **pública** de Supabase. Los scripts de base de datos
(`scripts/lib/conexion.mjs`) la usan para verificar el certificado del servidor
(equivale a `sslmode=verify-full`). Se commitea porque CI también la necesita.

Descarga: dashboard del proyecto → Database → Settings → SSL Configuration → Download certificate.
```

- [ ] **Paso 19: Actualizar `CLAUDE.md`**

En `CLAUDE.md`, reemplazar el bullet que empieza con "- Base de datos: **solo Supabase en la nube**." por:

```markdown
- Base de datos: **solo Supabase en la nube** (proyecto de desarrollo). Credenciales en `.env.db` (ver `.env.db.example`; no se commitea).
  - `pnpm db:push`: aplica las migraciones (`--dry-run` para ver cuáles; `--yes` para confirmar).
  - `pnpm db:seed`: vuelve a cargar los datos ficticios (vacía las tablas antes).
  - `pnpm db:test`: tests pgTAP con el runner propio (`scripts/pgtap.mjs`), sin Docker.
  - `pnpm db:advisors` y `pnpm db:types`.
  - `pnpm env:local`: genera `.env.local` con la URL y la clave publicable.
  - Todos los scripts se niegan a correr contra otro proyecto que no sea el de desarrollo.
```

- [ ] **Paso 20: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm test
pnpm lint
pnpm typecheck
pnpm db:test; echo "salida: $?"
```

Esperado:
- Vitest: 124 tests en verde (98 + 26).
- `lint` y `typecheck` sin errores.
- `pnpm db:test` todavía no tiene `.env.db`: termina con `Falta SUPABASE_REF_DESARROLLO (20 letras minúsculas) en .env.db` y `salida: 1`. Confirma que el guardia funciona antes de que exista el proyecto.

- [ ] **Paso 21: Commit**

```bash
git add scripts vitest.config.mts package.json pnpm-lock.yaml .gitignore .env.example .env.db.example \
  supabase/seed.sql supabase/certificados/LEEME.md CLAUDE.md
git commit -m "chore: correr los scripts de base contra el proyecto de desarrollo en la nube

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 2: Proyecto de desarrollo en Supabase

Crea el proyecto en la nube, aplica las migraciones, carga los datos ficticios y comprueba que los 113 tests pgTAP siguen en verde. Los pasos 1 a 3 los hace **el usuario** (cuenta, contraseñas y tokens). El agente no ve ni pide la contraseña de la base: el usuario la escribe en `.env.db`.

**Archivos:**
- Crear: `supabase/certificados/prod-ca-2021.crt` (lo descarga el usuario)
- Crear (no se commitea): `.env.db`, `.env.local`
- Modificar: `src/lib/supabase/database.types.ts` (regenerado), `docs/superpowers/plans/2026-11-29-plan-2-sitio-publico.md` (notas)

**Interfaces:**
- Consume: los scripts de la tarea 1.
- Produce: el proyecto de desarrollo con el esquema y los datos ficticios; `.env.local` apuntando a la nube. Las tareas 4 en adelante leen esos datos.

- [ ] **Paso 1 (usuario): Crear el proyecto**

En la cuenta nueva de Supabase (spec, sección 4):
1. Crear el proyecto `rumbo-desarrollo` en la región **South America (São Paulo)**, `sa-east-1`. Guardar la contraseña de la base en un gestor de contraseñas.
2. Integrations → Data API → Settings: confirmar que las tablas nuevas **no** se exponen solas (es el valor por defecto desde 2026-10-30).
3. Authentication → Sign In / Providers: confirmar que **Anonymous sign-ins** está deshabilitado. Google OAuth y el login con contraseña para tests se configuran en el plan 3.
4. Authentication → URL Configuration: `Site URL` = `http://localhost:3000`; agregar `http://localhost:3000/**` a las Redirect URLs.
5. Database → Settings → SSL Configuration: descargar el certificado y guardarlo como `supabase/certificados/prod-ca-2021.crt`.

- [ ] **Paso 2 (usuario): Token de la CLI**

Crear un token de acceso personal **con alcance limitado** a la organización del proyecto (dashboard → Account → Access Tokens). Los permisos que necesita cada comando están en la guía de tokens de Supabase (https://supabase.com/docs/guides/platform/personal-access-tokens): `gen types`, `db advisors` y `projects api-keys`. `db push` usa la contraseña de la base, no el token. Después, en el prompt de Claude Code:

```
! pnpm exec supabase login --token <token> --name rumbo
```

- [ ] **Paso 3 (usuario): Completar `.env.db`**

```bash
cp .env.db.example .env.db
```

Completar `SUPABASE_REF_DESARROLLO` y `SUPABASE_DB_URL_DESARROLLO` (dashboard → Connect → Session pooler). Dejar `SUPABASE_REF_PRODUCCION` vacío hasta el plan 5.

- [ ] **Paso 4: Aplicar las migraciones**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm db:push --dry-run
```

Esperado: lista las 5 migraciones de `supabase/migrations/` (de `esquema_base` a `endurecer_permisos`). Después:

```bash
pnpm db:push --yes
```

Esperado: `Finished supabase db push.` Si la CLI pide vincular el proyecto (`supabase link`), correr `pnpm exec supabase link --project-ref <ref>` y repetir.

- [ ] **Paso 5: Cargar los datos ficticios y correr pgTAP**

```bash
pnpm db:seed
pnpm db:test
```

Esperado:
- `Datos ficticios cargados: 9 conductores, 136 turnos, 2 disponibles.` (68 días con turno día y noche).
- 6 archivos con `✓` y `113 tests en verde, 0 archivo(s) con fallas.`

Si falla la conexión con `self-signed certificate in certificate chain` o `unable to verify`, el certificado descargado no es el correcto: volver a descargarlo. **No** desactivar la verificación.

Si un test falla solo en la nube (por ejemplo, porque los permisos por defecto del proyecto hospedado difieren de los del stack local), corregir con una migración nueva (`pnpm exec supabase migration new <nombre>`) y su test, como se hizo con `endurecer_permisos`, y anotarlo en las notas de este plan.

- [ ] **Paso 6: Advisors y tipos**

```bash
pnpm db:advisors
pnpm db:types
git diff --stat src/lib/supabase/database.types.ts
```

Esperado:
- Advisors de seguridad sin hallazgos WARN ni ERROR (termina con código 0).
- Los tipos regenerados no cambian tablas ni funciones. Si el diff solo toca metadatos (por ejemplo, la versión de PostgREST), se commitea igual.

- [ ] **Paso 7: Generar `.env.local` y probar la app**

```bash
pnpm env:local
cat .env.local | sed 's/=sb_publishable_.*/=sb_publishable_***/'
pnpm typecheck && pnpm test
```

Esperado: `.env.local` con `NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co` y una clave `sb_publishable_…`. Si `supabase projects api-keys -o json` no devuelve JSON en esta versión de la CLI, probar con `--output-format json` en `scripts/generar-env-local.mjs`. Como último recurso, copiar la clave publicable del dashboard (Settings → API Keys).

- [ ] **Paso 8: Commit**

```bash
git add supabase/certificados/prod-ca-2021.crt src/lib/supabase/database.types.ts
git commit -m "chore: conectar el proyecto de desarrollo de Supabase en la nube

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 3: Repositorio en GitHub y CI

Los E2E solo corren en GitHub Actions (en la Mac no hay navegadores). Esta tarea adelanta el workflow de CI del plan 5: lint, tipos, Vitest, pgTAP contra desarrollo y Playwright en un celular emulado.

**Archivos:**
- Crear: `.github/workflows/ci.yml`
- Modificar: `playwright.config.ts` (reporte HTML en CI)

**Interfaces:**
- Consume: `pnpm db:test` y `pnpm db:seed` (tarea 1), el proyecto de desarrollo (tarea 2).
- Produce: el PR del plan 2 con checks `calidad`, `base-de-datos` y `e2e`. Cada tarea siguiente se verifica con un push a la rama y `gh pr checks --watch`.

**Acciones hacia afuera:** crear el repo, subir secretos y pushear publican información. **Confirmar con el usuario antes de cada una** (pasos 1, 2 y 5).

- [ ] **Paso 1 (con confirmación): Crear el repo privado**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
gh repo view tonchiserra/rumbo >/dev/null 2>&1 && echo "YA EXISTE: no crear" || echo "no existe"
```

Si no existe y el usuario confirma:

```bash
gh repo create rumbo --private --source . --remote origin
git push -u origin main
```

Esperado: `origin` apunta a `github.com/tonchiserra/rumbo` (privado) y `main` queda subido con la historia del plan 1.

- [ ] **Paso 2 (con confirmación): Cargar los secretos de CI**

Los valores se leen de `.env.local` y `.env.db` y van directo a `gh` por una tubería: no se imprimen. `printf %s "$(…)"` quita el salto de línea final.

```bash
cd /Users/tonchi/Desktop/Projects/transporte
for clave in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; do
  printf %s "$(grep "^${clave}=" .env.local | cut -d= -f2-)" | gh secret set "$clave"
done
for clave in SUPABASE_REF_DESARROLLO SUPABASE_DB_URL_DESARROLLO; do
  printf %s "$(grep "^${clave}=" .env.db | cut -d= -f2-)" | gh secret set "$clave"
done
gh secret list
```

Esperado: `gh secret list` muestra los 4 nombres (sin valores).

- [ ] **Paso 3: Reporte HTML de Playwright en CI**

En `playwright.config.ts`, reemplazar la línea `reporter`:

```ts
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
```

- [ ] **Paso 4: Crear el workflow**

Las acciones van fijadas por SHA (con la versión en el comentario). Los jobs que tocan la base de desarrollo comparten el grupo de concurrencia `supabase-desarrollo`: pgTAP bloquea tablas mientras corre y el E2E vuelve a sembrar los datos, así que nunca corren a la vez.

Crear `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  calidad:
    name: Lint, tipos y tests unitarios
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version: '22'
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test

  base-de-datos:
    name: Tests pgTAP (desarrollo)
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    concurrency:
      group: supabase-desarrollo
      cancel-in-progress: false
    env:
      SUPABASE_REF_DESARROLLO: ${{ secrets.SUPABASE_REF_DESARROLLO }}
      SUPABASE_DB_URL_DESARROLLO: ${{ secrets.SUPABASE_DB_URL_DESARROLLO }}
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version: '22'
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm db:test

  e2e:
    name: E2E en celular (Playwright)
    needs: [calidad, base-de-datos]
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    concurrency:
      group: supabase-desarrollo
      cancel-in-progress: false
    env:
      NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }}
      SUPABASE_REF_DESARROLLO: ${{ secrets.SUPABASE_REF_DESARROLLO }}
      SUPABASE_DB_URL_DESARROLLO: ${{ secrets.SUPABASE_DB_URL_DESARROLLO }}
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version: '22'
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      # Los datos ficticios tienen fechas relativas (disponibles por 1 a 3 h, viajes de los próximos días).
      - name: Volver a cargar los datos ficticios
        run: pnpm db:seed
      - name: Instalar Chromium
        run: pnpm exec playwright install --with-deps chromium
      - run: pnpm test:e2e
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
```

Revisar el workflow con la skill `gha-security-review` antes de commitear. Esperado: sin hallazgos (no usa `pull_request_target`, no interpola datos del evento en `run:`, `persist-credentials: false` y permisos de solo lectura).

- [ ] **Paso 5 (con confirmación): Commit, push de la rama y PR**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
git add .github/workflows/ci.yml playwright.config.ts
git commit -m "ci: correr lint, tipos, Vitest, pgTAP y Playwright en GitHub Actions

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -u origin plan-2/sitio-publico
gh pr create --draft --base main --title "Plan 2: sitio público" --body "$(cat <<'EOF'
Implementa el plan 2 (docs/superpowers/plans/2026-11-29-plan-2-sitio-publico.md): base en la nube, CI y sitio público.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
gh pr checks --watch
```

Esperado: los 3 checks en verde. El E2E corre los 2 smoke tests del plan 1.

Si `base-de-datos` falla al conectar, revisar que el secreto `SUPABASE_DB_URL_DESARROLLO` use el **pooler de sesión** (los runners de GitHub no tienen IPv6, y la conexión directa de Supabase es solo IPv6).

**Nota:** si dos PRs corren a la vez, GitHub cancela el job pendiente más viejo del grupo `supabase-desarrollo`. Con un solo PR activo no pasa.

---

### Tarea 4: Capa de datos públicos

Funciones de lectura cacheadas (`'use cache'` + `cacheTag` + `cacheLife`) con el cliente público, más los mapeos de filas a tipos de la app y los ayudantes de dominio que usan las pantallas. Los mapeos y ayudantes llevan tests; las lecturas se validan con `typecheck` (supabase-js infiere el tipo de cada `select`) y con el build de la tarea 5.

**Archivos:**
- Crear: `src/lib/datos/tipos.ts`, `src/lib/datos/columnas.ts`
- Crear: `src/lib/datos/tags.ts` (+ `tags.test.ts`), `src/lib/datos/mapeos.ts` (+ `mapeos.test.ts`), `src/lib/datos/fotos.ts` (+ `fotos.test.ts`)
- Crear: `src/lib/datos/localidades.ts`, `servicios.ts`, `conductores.ts`, `guardias.ts`, `tarifas.ts`, `viajes.ts`, `disponibilidades.ts`
- Crear: `src/lib/tiempo.ts`
- Modificar: `src/lib/dominio/slug.ts`, `src/lib/dominio/contacto.ts`, `src/lib/dominio/formato.ts` y sus tests

**Interfaces:**
- Consume: `crearClientePublico()` (`@/lib/supabase/publico`), `ConfigTurnos`/`Franja` (`@/lib/dominio/turnos`), `Tarifa` (`@/lib/dominio/tarifas`), `esCelularAR` (`@/lib/dominio/telefono`).
- Produce (tipos, en `@/lib/datos/tipos`): `Localidad`, `Servicio`, `Vehiculo`, `ConductorPublico`, `ConductorResumen`, `TurnoPublico`, `Destino`, `TarifasLocalidad`, `ViajePublico`, `Disponibilidad`.
- Produce (lecturas, `server-only`):
  - `obtenerLocalidad(slug: string): Promise<Localidad | null>`, `obtenerLocalidadOFallar(slug: string): Promise<Localidad>` (llama a `notFound()`), `listarSlugsLocalidades(): Promise<string[]>`
  - `listarServicios(): Promise<Servicio[]>`
  - `listarConductores(localidadId: string): Promise<ConductorPublico[]>`, `obtenerConductor(localidadId: string, slug: string): Promise<ConductorPublico | null>`
  - `obtenerTurnos(localidad: { id: string; slug: string }, desde: string, hasta: string): Promise<TurnoPublico[]>` (fechas `YYYY-MM-DD`, máximo 62 días)
  - `obtenerTarifas(localidadId: string): Promise<TarifasLocalidad>`
  - `listarViajes(localidadId: string): Promise<ViajePublico[]>`
  - `listarDisponibilidades(localidadId: string): Promise<Disponibilidad[]>`
  - `ahoraEnServidor(): Promise<Date>` y `horaDeReferencia(): Promise<string>` (`@/lib/tiempo`)
- Produce (puros): `tags.*`, `urlPublicaFoto(supabaseUrl, fotoPath)`, `resumirConductor(c)`, `esSlugValido(texto)`, `numeroWhatsApp({ telefono, whatsapp })`, `textoAntiguedad(dias)`, `textoVehiculo(vehiculo)`, `iniciales(nombre)`, `capitalizar(texto)`.

**Reglas de caché de este plan:**
- Solo el cliente público (sin cookies) se usa dentro de `'use cache'`.
- Los tags usan el **id** de la localidad (las Server Actions de los planes 3 y 4 conocen el `localidad_id` del registro que cambian).
- `cacheLife`: `'days'` para catálogos (localidades, servicios), `'hours'` para conductores, guardias, tarifas y viajes, `'minutes'` para disponibilidades. Las mutaciones de los planes 3 y 4 invalidan por tag, así que la vida del caché es solo el techo.
- Una lectura que no encuentra nada devuelve `null`; el componente que la llama decide `notFound()`. `notFound()` nunca va dentro de `'use cache'`.
- La hora actual: `ahoraEnServidor()` (hace `await io()`, va dentro de `<Suspense>`) para lo que cambia con el turno; `horaDeReferencia()` (cacheada por hora) para cálculos por día en páginas estáticas, como la antigüedad de una tarifa.

- [ ] **Paso 1: Tests de los ayudantes de dominio**

En `src/lib/dominio/slug.test.ts`, reemplazar el import por:

```ts
import { esSlugValido, LARGO_MAXIMO_SLUG, slugify, slugUnico } from './slug'
```

y agregar al final:

```ts
describe('esSlugValido', () => {
  it.each(['ana-perez', 'totoras', 'a1-b2'])('acepta %s', (slug) => {
    expect(esSlugValido(slug)).toBe(true)
  })

  it.each(['', 'Ana', '-ana', 'ana-', 'ana--perez', 'ana perez', '_', 'a'.repeat(LARGO_MAXIMO_SLUG + 1)])(
    'rechaza "%s"',
    (slug) => {
      expect(esSlugValido(slug)).toBe(false)
    },
  )
})
```

En `src/lib/dominio/contacto.test.ts`, reemplazar el import por:

```ts
import { linkLlamada, linkWhatsApp, mensajeContacto, mensajeReservaViaje, numeroWhatsApp, primerNombre } from './contacto'
```

y agregar al final:

```ts
describe('numeroWhatsApp', () => {
  it('usa el WhatsApp cargado', () => {
    expect(numeroWhatsApp({ telefono: '+543476400000', whatsapp: '+5493476000001' })).toBe('+5493476000001')
  })

  it('si no hay WhatsApp, usa el teléfono cuando es celular', () => {
    expect(numeroWhatsApp({ telefono: '+5493476000001', whatsapp: null })).toBe('+5493476000001')
  })

  it('si no hay WhatsApp y el teléfono es fijo, no hay WhatsApp', () => {
    expect(numeroWhatsApp({ telefono: '+543476400000', whatsapp: null })).toBeNull()
  })
})
```

En `src/lib/dominio/formato.test.ts`, reemplazar el import por:

```ts
import { capitalizar, fechaLarga, formatearPrecio, horaCorta, iniciales, textoAntiguedad, textoVehiculo } from './formato'
```

y agregar al final:

```ts
describe('textoAntiguedad', () => {
  it.each([
    [0, 'Actualizado hoy'],
    [1, 'Actualizado ayer'],
    [12, 'Actualizado hace 12 días'],
  ])('%i días → %s', (dias, esperado) => {
    expect(textoAntiguedad(dias)).toBe(esperado)
  })
})

describe('textoVehiculo', () => {
  it('une marca y modelo, color y lugares', () => {
    expect(textoVehiculo({ marca: 'Toyota', modelo: 'Etios', color: 'Gris', lugares: 4 })).toBe('Toyota Etios · Gris · 4 lugares')
  })

  it('omite lo que falta y usa singular para un lugar', () => {
    expect(textoVehiculo({ marca: null, modelo: 'Spin', color: null, lugares: 1 })).toBe('Spin · 1 lugar')
  })

  it('devuelve null si no hay datos', () => {
    expect(textoVehiculo({ marca: null, modelo: null, color: null, lugares: null })).toBeNull()
  })
})

describe('iniciales', () => {
  it.each([
    ['Ana Pérez', 'AP'],
    ['  ana   maría pérez ', 'AP'],
    ['Bruno', 'B'],
    ['', ''],
  ])('%s → %s', (nombre, esperado) => {
    expect(iniciales(nombre)).toBe(esperado)
  })
})

describe('capitalizar', () => {
  it('pasa a mayúscula solo la primera letra', () => {
    expect(capitalizar('jueves 12 de noviembre')).toBe('Jueves 12 de noviembre')
    expect(capitalizar('')).toBe('')
  })
})
```

- [ ] **Paso 2: Tests de tags, fotos y mapeos**

Crear `src/lib/datos/tags.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { tags } from './tags'

// Los planes 3 y 4 invalidan estos mismos tags desde las Server Actions: cambiar un nombre acá es un cambio de contrato.
describe('tags', () => {
  it('arma los tags por localidad y por entidad', () => {
    expect(tags.localidades()).toBe('localidades')
    expect(tags.servicios()).toBe('servicios')
    expect(tags.conductores('loc-1')).toBe('conductores:loc-1')
    expect(tags.conductor('con-1')).toBe('conductor:con-1')
    expect(tags.guardias('loc-1')).toBe('guardias:loc-1')
    expect(tags.tarifas('loc-1')).toBe('tarifas:loc-1')
    expect(tags.viajes('loc-1')).toBe('viajes:loc-1')
    expect(tags.disponibilidades('loc-1')).toBe('disponibilidades:loc-1')
  })
})
```

Crear `src/lib/datos/fotos.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { urlPublicaFoto } from './fotos'

describe('urlPublicaFoto', () => {
  it('arma la URL pública del bucket de fotos', () => {
    expect(urlPublicaFoto('https://abc.supabase.co', 'c1/foto.webp')).toBe(
      'https://abc.supabase.co/storage/v1/object/public/fotos-conductores/c1/foto.webp',
    )
  })

  it('tolera la barra final de la URL base y codifica cada tramo de la ruta', () => {
    expect(urlPublicaFoto('https://abc.supabase.co/', 'c1/mi foto.webp')).toBe(
      'https://abc.supabase.co/storage/v1/object/public/fotos-conductores/c1/mi%20foto.webp',
    )
  })
})
```

Crear `src/lib/datos/mapeos.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import {
  aConductorPublico,
  aDisponibilidad,
  aLocalidad,
  aTarifa,
  aTurnoPublico,
  aViajePublico,
  resumirConductor,
  type FilaConductor,
} from './mapeos'

const FILA_CONDUCTOR: FilaConductor = {
  id: 'c1',
  slug: 'ana-perez',
  nombre: 'Ana Pérez',
  foto_path: null,
  telefono: '+5493476000101',
  whatsapp: null,
  bio: 'Viajes en el pueblo.',
  vehiculo_marca: 'Toyota',
  vehiculo_modelo: 'Etios',
  vehiculo_color: 'Gris',
  vehiculo_lugares: 4,
  conductor_servicios: [
    { servicios: { slug: 'larga-distancia', nombre: 'Larga distancia' } },
    { servicios: { slug: 'dentro-del-pueblo', nombre: 'Dentro del pueblo' } },
    { servicios: null },
  ],
}

describe('aLocalidad', () => {
  it('agrupa la configuración de turnos', () => {
    expect(
      aLocalidad({
        id: 'l1',
        slug: 'totoras',
        nombre: 'Totoras',
        provincia: 'Santa Fe',
        zona_horaria: 'America/Argentina/Buenos_Aires',
        inicio_turno_dia: '06:00:00',
        inicio_turno_noche: '22:00:00',
      }),
    ).toEqual({
      id: 'l1',
      slug: 'totoras',
      nombre: 'Totoras',
      provincia: 'Santa Fe',
      config: { zonaHoraria: 'America/Argentina/Buenos_Aires', inicioTurnoDia: '06:00:00', inicioTurnoNoche: '22:00:00' },
    })
  })
})

describe('aConductorPublico', () => {
  it('pasa a camelCase, agrupa el vehículo y ordena los servicios por nombre', () => {
    expect(aConductorPublico(FILA_CONDUCTOR)).toEqual({
      id: 'c1',
      slug: 'ana-perez',
      nombre: 'Ana Pérez',
      fotoPath: null,
      telefono: '+5493476000101',
      whatsapp: null,
      bio: 'Viajes en el pueblo.',
      vehiculo: { marca: 'Toyota', modelo: 'Etios', color: 'Gris', lugares: 4 },
      servicios: [
        { slug: 'dentro-del-pueblo', nombre: 'Dentro del pueblo' },
        { slug: 'larga-distancia', nombre: 'Larga distancia' },
      ],
    })
  })
})

describe('resumirConductor', () => {
  it('deja solo lo necesario para una lista, con el vehículo como texto', () => {
    expect(resumirConductor(aConductorPublico(FILA_CONDUCTOR))).toEqual({
      id: 'c1',
      slug: 'ana-perez',
      nombre: 'Ana Pérez',
      fotoPath: null,
      telefono: '+5493476000101',
      whatsapp: null,
      vehiculo: 'Toyota Etios · Gris · 4 lugares',
    })
  })
})

describe('aTurnoPublico', () => {
  it('mantiene slug y foto en null cuando el perfil no es visible', () => {
    expect(
      aTurnoPublico({
        fecha: '2026-12-01',
        franja: 'noche',
        conductor_id: 'c9',
        nombre: 'Iván Molina',
        telefono: '+5493476000109',
        whatsapp: null,
        slug: null,
        foto_path: null,
      }),
    ).toEqual({
      fecha: '2026-12-01',
      franja: 'noche',
      conductorId: 'c9',
      nombre: 'Iván Molina',
      telefono: '+5493476000109',
      whatsapp: null,
      slug: null,
      fotoPath: null,
    })
  })
})

describe('aTarifa', () => {
  it('pasa a camelCase', () => {
    expect(aTarifa({ destino_id: 'd1', conductor_id: null, precio: 45000, actualizado_at: '2026-11-01T00:00:00+00:00' })).toEqual({
      destinoId: 'd1',
      conductorId: null,
      precio: 45000,
      actualizadoAt: '2026-11-01T00:00:00+00:00',
    })
  })
})

describe('aViajePublico', () => {
  it('pasa a camelCase y deja los datos del conductor anidados', () => {
    expect(
      aViajePublico({
        id: 'v1',
        origen: 'Totoras',
        destino: 'Rosario',
        sale_at: '2026-12-02T10:00:00+00:00',
        lugares_total: 5,
        lugares_libres: 4,
        precio_por_persona: 12000,
        punto_encuentro: 'Plaza San Martín',
        notas: null,
        conductores: { nombre: 'Bruno Gómez', slug: 'bruno-gomez', telefono: '+5493476000102', whatsapp: null },
      }),
    ).toEqual({
      id: 'v1',
      origen: 'Totoras',
      destino: 'Rosario',
      saleAt: '2026-12-02T10:00:00+00:00',
      lugaresTotal: 5,
      lugaresLibres: 4,
      precioPorPersona: 12000,
      puntoEncuentro: 'Plaza San Martín',
      notas: null,
      conductor: { nombre: 'Bruno Gómez', slug: 'bruno-gomez', telefono: '+5493476000102', whatsapp: null },
    })
  })
})

describe('aDisponibilidad', () => {
  it('pasa a camelCase', () => {
    expect(aDisponibilidad({ conductor_id: 'c1', hasta: '2026-12-01T18:00:00+00:00' })).toEqual({
      conductorId: 'c1',
      hasta: '2026-12-01T18:00:00+00:00',
    })
  })
})
```

- [ ] **Paso 3: Correr los tests y confirmar que fallan**

Correr: `pnpm test src/lib`
Esperado: FAIL. Faltan `esSlugValido`, `numeroWhatsApp`, `textoAntiguedad`, `textoVehiculo`, `iniciales`, `capitalizar` y los módulos `./tags`, `./fotos` y `./mapeos`.

- [ ] **Paso 4: Implementar los ayudantes de dominio**

En `src/lib/dominio/slug.ts`, agregar al final:

```ts
const FORMATO_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Mismo formato que el CHECK de la base. Se usa para descartar URLs inválidas antes de consultar (y de crear entradas de caché). */
export function esSlugValido(texto: string): boolean {
  return texto.length <= LARGO_MAXIMO_SLUG && FORMATO_SLUG.test(texto)
}
```

En `src/lib/dominio/contacto.ts`, agregar al principio `import { esCelularAR } from './telefono'` (junto al import existente) y al final:

```ts
/** Número para WhatsApp: el cargado o, si no hay, el teléfono cuando es celular. Un fijo no tiene WhatsApp. */
export function numeroWhatsApp({ telefono, whatsapp }: { telefono: string; whatsapp: string | null }): string | null {
  if (whatsapp) return whatsapp
  return esCelularAR(telefono) ? telefono : null
}
```

En `src/lib/dominio/formato.ts`, agregar al final:

```ts
/** "Actualizado hoy", "Actualizado ayer", "Actualizado hace 12 días" (spec 8.3). */
export function textoAntiguedad(dias: number): string {
  if (dias <= 0) return 'Actualizado hoy'
  if (dias === 1) return 'Actualizado ayer'
  return `Actualizado hace ${dias} días`
}

/** "Toyota Etios · Gris · 4 lugares". null si no hay ningún dato del vehículo. */
export function textoVehiculo({
  marca,
  modelo,
  color,
  lugares,
}: {
  marca: string | null
  modelo: string | null
  color: string | null
  lugares: number | null
}): string | null {
  const partes = [
    [marca, modelo].filter((parte): parte is string => Boolean(parte)).join(' '),
    color ?? '',
    lugares ? (lugares === 1 ? '1 lugar' : `${lugares} lugares`) : '',
  ].filter((parte) => parte.length > 0)
  return partes.length > 0 ? partes.join(' · ') : null
}

/** Primera letra del primer y del último nombre: "Ana María Pérez" → "AP". */
export function iniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter((palabra) => palabra.length > 0)
  const primera = palabras[0]?.charAt(0) ?? ''
  const ultima = palabras.length > 1 ? (palabras.at(-1)?.charAt(0) ?? '') : ''
  return `${primera}${ultima}`.toLocaleUpperCase('es-AR')
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es-AR') + texto.slice(1)
}
```

- [ ] **Paso 5: Tipos, columnas, tags y fotos**

Crear `src/lib/datos/tipos.ts`:

```ts
import type { Tarifa } from '@/lib/dominio/tarifas'
import type { ConfigTurnos, Franja } from '@/lib/dominio/turnos'

export type Localidad = { id: string; slug: string; nombre: string; provincia: string; config: ConfigTurnos }

export type Servicio = { slug: string; nombre: string }

export type Vehiculo = { marca: string | null; modelo: string | null; color: string | null; lugares: number | null }

export type ConductorPublico = {
  id: string
  slug: string
  nombre: string
  fotoPath: string | null
  telefono: string
  whatsapp: string | null
  bio: string | null
  vehiculo: Vehiculo
  servicios: Servicio[]
}

/** Lo mínimo para mostrar a un conductor en una lista. Es lo que se pasa a los componentes de cliente. */
export type ConductorResumen = Pick<ConductorPublico, 'id' | 'slug' | 'nombre' | 'fotoPath' | 'telefono' | 'whatsapp'> & {
  vehiculo: string | null
}

export type TurnoPublico = {
  fecha: string
  franja: Franja
  conductorId: string
  nombre: string
  telefono: string
  whatsapp: string | null
  /** null si el perfil del conductor no es visible (spec 8.5). */
  slug: string | null
  fotoPath: string | null
}

export type Destino = { id: string; nombre: string }

export type TarifasLocalidad = { destinos: Destino[]; tarifas: Tarifa[] }

export type ViajePublico = {
  id: string
  origen: string
  destino: string
  saleAt: string
  lugaresTotal: number
  lugaresLibres: number
  precioPorPersona: number
  puntoEncuentro: string | null
  notas: string | null
  conductor: { nombre: string; slug: string; telefono: string; whatsapp: string | null }
}

export type Disponibilidad = { conductorId: string; hasta: string }
```

Crear `src/lib/datos/columnas.ts`:

```ts
/**
 * Columnas públicas de `conductores`. El rol anon tiene SELECT solo sobre estas (migración "seguridad"),
 * así que las lecturas anónimas listan columnas: nunca `select('*')`.
 * Van `as const` para que supabase-js infiera el tipo de cada fila.
 */
export const COLUMNAS_CONDUCTOR_PUBLICO =
  'id, slug, nombre, foto_path, telefono, whatsapp, bio, vehiculo_marca, vehiculo_modelo, vehiculo_color, vehiculo_lugares' as const

/** Conductor con sus servicios, a través de la tabla de relación. */
export const SELECCION_CONDUCTOR = `${COLUMNAS_CONDUCTOR_PUBLICO}, conductor_servicios(servicios(slug, nombre))` as const

/** `!inner` descarta el viaje si RLS oculta al conductor. */
export const SELECCION_VIAJE =
  'id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona, punto_encuentro, notas, conductores!inner(nombre, slug, telefono, whatsapp)' as const

export const COLUMNAS_LOCALIDAD = 'id, slug, nombre, provincia, zona_horaria, inicio_turno_dia, inicio_turno_noche' as const
```

Crear `src/lib/datos/tags.ts`:

```ts
/**
 * Tags de caché (spec, sección 5). Las lecturas los declaran con cacheTag y las Server Actions
 * de los planes 3 y 4 los invalidan con updateTag / revalidateTag(tag, 'max').
 * Los de localidad usan el id (uuid), no el slug.
 */
export const tags = {
  localidades: () => 'localidades',
  servicios: () => 'servicios',
  conductores: (localidadId: string) => `conductores:${localidadId}`,
  conductor: (conductorId: string) => `conductor:${conductorId}`,
  guardias: (localidadId: string) => `guardias:${localidadId}`,
  tarifas: (localidadId: string) => `tarifas:${localidadId}`,
  viajes: (localidadId: string) => `viajes:${localidadId}`,
  disponibilidades: (localidadId: string) => `disponibilidades:${localidadId}`,
} as const
```

Crear `src/lib/datos/fotos.ts`:

```ts
export const BUCKET_FOTOS = 'fotos-conductores'

/** URL pública de una foto (el bucket es de lectura pública; ver la migración storage_fotos). */
export function urlPublicaFoto(supabaseUrl: string, fotoPath: string): string {
  const base = supabaseUrl.replace(/\/+$/, '')
  const ruta = fotoPath.split('/').map(encodeURIComponent).join('/')
  return `${base}/storage/v1/object/public/${BUCKET_FOTOS}/${ruta}`
}
```

- [ ] **Paso 6: Mapeos**

Crear `src/lib/datos/mapeos.ts`:

```ts
import { textoVehiculo } from '@/lib/dominio/formato'
import type { Tarifa } from '@/lib/dominio/tarifas'
import type { Franja } from '@/lib/dominio/turnos'
import type {
  ConductorPublico,
  ConductorResumen,
  Disponibilidad,
  Localidad,
  TurnoPublico,
  ViajePublico,
} from './tipos'

// Los tipos de fila describen lo que devuelve cada select de @/lib/datos/columnas.
// Los campos nullable aceptan null aunque el tipo generado diga string (pasa con las columnas de turnos_publicos).

export type FilaLocalidad = {
  id: string
  slug: string
  nombre: string
  provincia: string
  zona_horaria: string
  inicio_turno_dia: string
  inicio_turno_noche: string
}

export function aLocalidad(fila: FilaLocalidad): Localidad {
  return {
    id: fila.id,
    slug: fila.slug,
    nombre: fila.nombre,
    provincia: fila.provincia,
    config: {
      zonaHoraria: fila.zona_horaria,
      inicioTurnoDia: fila.inicio_turno_dia,
      inicioTurnoNoche: fila.inicio_turno_noche,
    },
  }
}

export type FilaConductor = {
  id: string
  slug: string
  nombre: string
  foto_path: string | null
  telefono: string
  whatsapp: string | null
  bio: string | null
  vehiculo_marca: string | null
  vehiculo_modelo: string | null
  vehiculo_color: string | null
  vehiculo_lugares: number | null
  conductor_servicios: { servicios: { slug: string; nombre: string } | null }[]
}

export function aConductorPublico(fila: FilaConductor): ConductorPublico {
  const servicios = fila.conductor_servicios
    .flatMap(({ servicios: servicio }) => (servicio ? [{ slug: servicio.slug, nombre: servicio.nombre }] : []))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  return {
    id: fila.id,
    slug: fila.slug,
    nombre: fila.nombre,
    fotoPath: fila.foto_path,
    telefono: fila.telefono,
    whatsapp: fila.whatsapp,
    bio: fila.bio,
    vehiculo: {
      marca: fila.vehiculo_marca,
      modelo: fila.vehiculo_modelo,
      color: fila.vehiculo_color,
      lugares: fila.vehiculo_lugares,
    },
    servicios,
  }
}

export function resumirConductor(conductor: ConductorPublico): ConductorResumen {
  return {
    id: conductor.id,
    slug: conductor.slug,
    nombre: conductor.nombre,
    fotoPath: conductor.fotoPath,
    telefono: conductor.telefono,
    whatsapp: conductor.whatsapp,
    vehiculo: textoVehiculo(conductor.vehiculo),
  }
}

export type FilaTurnoPublico = {
  fecha: string
  franja: Franja
  conductor_id: string
  nombre: string
  telefono: string
  whatsapp: string | null
  slug: string | null
  foto_path: string | null
}

export function aTurnoPublico(fila: FilaTurnoPublico): TurnoPublico {
  return {
    fecha: fila.fecha,
    franja: fila.franja,
    conductorId: fila.conductor_id,
    nombre: fila.nombre,
    telefono: fila.telefono,
    whatsapp: fila.whatsapp,
    slug: fila.slug,
    fotoPath: fila.foto_path,
  }
}

export type FilaTarifa = { destino_id: string; conductor_id: string | null; precio: number; actualizado_at: string }

export function aTarifa(fila: FilaTarifa): Tarifa {
  return {
    destinoId: fila.destino_id,
    conductorId: fila.conductor_id,
    precio: fila.precio,
    actualizadoAt: fila.actualizado_at,
  }
}

export type FilaViaje = {
  id: string
  origen: string
  destino: string
  sale_at: string
  lugares_total: number
  lugares_libres: number
  precio_por_persona: number
  punto_encuentro: string | null
  notas: string | null
  conductores: { nombre: string; slug: string; telefono: string; whatsapp: string | null }
}

export function aViajePublico(fila: FilaViaje): ViajePublico {
  return {
    id: fila.id,
    origen: fila.origen,
    destino: fila.destino,
    saleAt: fila.sale_at,
    lugaresTotal: fila.lugares_total,
    lugaresLibres: fila.lugares_libres,
    precioPorPersona: fila.precio_por_persona,
    puntoEncuentro: fila.punto_encuentro,
    notas: fila.notas,
    conductor: {
      nombre: fila.conductores.nombre,
      slug: fila.conductores.slug,
      telefono: fila.conductores.telefono,
      whatsapp: fila.conductores.whatsapp,
    },
  }
}

export type FilaDisponibilidad = { conductor_id: string; hasta: string }

export function aDisponibilidad(fila: FilaDisponibilidad): Disponibilidad {
  return { conductorId: fila.conductor_id, hasta: fila.hasta }
}
```

- [ ] **Paso 7: Correr los tests**

Correr: `pnpm test`
Esperado: PASS, todos en verde (los de la tarea 1 más los nuevos de este paso).

- [ ] **Paso 8: La hora actual**

Crear `src/lib/tiempo.ts`:

```ts
import 'server-only'
import { cacheLife, io } from 'next/cache'

/**
 * Hora actual del request. `io()` saca del prerender todo lo que viene después:
 * el componente que la usa tiene que estar dentro de <Suspense>. Para lo que cambia con el turno.
 */
export async function ahoraEnServidor(): Promise<Date> {
  await io()
  return new Date()
}

/**
 * Hora de referencia cacheada (se renueva cada hora). Para cálculos por día en páginas estáticas,
 * como "actualizado hace X días" o el rango de las próximas guardias. No sirve para el turno actual.
 */
export async function horaDeReferencia(): Promise<string> {
  'use cache'
  cacheLife('hours')
  return new Date().toISOString()
}
```

- [ ] **Paso 9: Lecturas de localidades y servicios**

Crear `src/lib/datos/localidades.ts`:

```ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { notFound } from 'next/navigation'
import { esSlugValido } from '@/lib/dominio/slug'
import { crearClientePublico } from '@/lib/supabase/publico'
import { COLUMNAS_LOCALIDAD } from './columnas'
import { aLocalidad } from './mapeos'
import { tags } from './tags'
import type { Localidad } from './tipos'

export async function obtenerLocalidad(slug: string): Promise<Localidad | null> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.localidades())
  const { data, error } = await crearClientePublico()
    .from('localidades')
    .select(COLUMNAS_LOCALIDAD)
    .eq('slug', slug)
    .eq('activa', true)
    .maybeSingle()
  if (error) throw new Error(`No se pudo leer la localidad: ${error.message}`)
  return data ? aLocalidad(data) : null
}

export async function listarSlugsLocalidades(): Promise<string[]> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.localidades())
  const { data, error } = await crearClientePublico().from('localidades').select('slug').eq('activa', true).order('slug')
  if (error) throw new Error(`No se pudieron leer las localidades: ${error.message}`)
  return data.map((fila) => fila.slug)
}

/** Para las páginas: valida el slug de la URL antes de consultar y responde 404 si no existe. */
export async function obtenerLocalidadOFallar(slug: string): Promise<Localidad> {
  const localidad = esSlugValido(slug) ? await obtenerLocalidad(slug) : null
  if (!localidad) notFound()
  return localidad
}
```

Crear `src/lib/datos/servicios.ts`:

```ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { tags } from './tags'
import type { Servicio } from './tipos'

export async function listarServicios(): Promise<Servicio[]> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.servicios())
  const { data, error } = await crearClientePublico().from('servicios').select('slug, nombre').order('nombre')
  if (error) throw new Error(`No se pudieron leer los servicios: ${error.message}`)
  return data
}
```

- [ ] **Paso 10: Lecturas de conductores y guardias**

Crear `src/lib/datos/conductores.ts`:

```ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { SELECCION_CONDUCTOR } from './columnas'
import { aConductorPublico } from './mapeos'
import { tags } from './tags'
import type { ConductorPublico } from './tipos'

/** Conductores activos y visibles de la localidad (lo filtra RLS), ordenados por nombre. */
export async function listarConductores(localidadId: string): Promise<ConductorPublico[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.conductores(localidadId))
  const { data, error } = await crearClientePublico()
    .from('conductores')
    .select(SELECCION_CONDUCTOR)
    .eq('localidad_id', localidadId)
    .order('nombre')
  if (error) throw new Error(`No se pudieron leer los conductores: ${error.message}`)
  return data.map(aConductorPublico)
}

export async function obtenerConductor(localidadId: string, slug: string): Promise<ConductorPublico | null> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.conductores(localidadId))
  const { data, error } = await crearClientePublico()
    .from('conductores')
    .select(SELECCION_CONDUCTOR)
    .eq('localidad_id', localidadId)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw new Error(`No se pudo leer el conductor: ${error.message}`)
  if (!data) return null
  cacheTag(tags.conductor(data.id))
  return aConductorPublico(data)
}
```

Crear `src/lib/datos/guardias.ts`:

```ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { aTurnoPublico } from './mapeos'
import { tags } from './tags'
import type { TurnoPublico } from './tipos'

/**
 * Turnos entre dos fechas (YYYY-MM-DD, máximo 62 días) vía turnos_publicos(): incluye nombre y teléfono
 * del conductor de guardia aunque su perfil no sea visible (spec 8.5).
 */
export async function obtenerTurnos(
  localidad: { id: string; slug: string },
  desde: string,
  hasta: string,
): Promise<TurnoPublico[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.guardias(localidad.id))
  const { data, error } = await crearClientePublico().rpc('turnos_publicos', {
    p_localidad_slug: localidad.slug,
    p_desde: desde,
    p_hasta: hasta,
  })
  if (error) throw new Error(`No se pudieron leer las guardias: ${error.message}`)
  return data.map(aTurnoPublico)
}
```

- [ ] **Paso 11: Lecturas de tarifas, viajes y disponibilidades**

Crear `src/lib/datos/tarifas.ts`:

```ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { aTarifa } from './mapeos'
import { tags } from './tags'
import type { TarifasLocalidad } from './tipos'

/** Destinos ordenados y todas las tarifas visibles de la localidad: las base y las de conductores visibles (RLS). */
export async function obtenerTarifas(localidadId: string): Promise<TarifasLocalidad> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.tarifas(localidadId))
  const cliente = crearClientePublico()
  const [destinos, tarifas] = await Promise.all([
    cliente.from('destinos').select('id, nombre').eq('localidad_id', localidadId).order('orden').order('nombre'),
    cliente.from('tarifas').select('destino_id, conductor_id, precio, actualizado_at').eq('localidad_id', localidadId),
  ])
  if (destinos.error) throw new Error(`No se pudieron leer los destinos: ${destinos.error.message}`)
  if (tarifas.error) throw new Error(`No se pudieron leer las tarifas: ${tarifas.error.message}`)
  return { destinos: destinos.data, tarifas: tarifas.data.map(aTarifa) }
}
```

Crear `src/lib/datos/viajes.ts`:

```ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { SELECCION_VIAJE } from './columnas'
import { aViajePublico } from './mapeos'
import { tags } from './tags'
import type { ViajePublico } from './tipos'

/**
 * Viajes publicados y futuros de conductores visibles (lo filtra RLS al llenar el caché).
 * Como el caché puede tener viajes que ya salieron, la pantalla vuelve a filtrar con la hora actual.
 */
export async function listarViajes(localidadId: string): Promise<ViajePublico[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.viajes(localidadId))
  const { data, error } = await crearClientePublico()
    .from('viajes_compartidos')
    .select(SELECCION_VIAJE)
    .eq('localidad_id', localidadId)
    .order('sale_at')
    .limit(100)
  if (error) throw new Error(`No se pudieron leer los viajes: ${error.message}`)
  return data.map(aViajePublico)
}
```

Crear `src/lib/datos/disponibilidades.ts`:

```ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { aDisponibilidad } from './mapeos'
import { tags } from './tags'
import type { Disponibilidad } from './tipos'

/**
 * Estado inicial de "Disponibles ahora". El componente de cliente lo corrige con Realtime y
 * vuelve a consultar al conectarse, así que unos minutos de caché no se notan.
 */
export async function listarDisponibilidades(localidadId: string): Promise<Disponibilidad[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag(tags.disponibilidades(localidadId))
  const { data, error } = await crearClientePublico()
    .from('disponibilidades')
    .select('conductor_id, hasta')
    .eq('localidad_id', localidadId)
    .gt('hasta', new Date().toISOString())
  if (error) throw new Error(`No se pudieron leer las disponibilidades: ${error.message}`)
  return data.map(aDisponibilidad)
}
```

- [ ] **Paso 12: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm typecheck
pnpm lint
pnpm test
```

Esperado: sin errores. `typecheck` valida cada `select` contra `database.types.ts`: si supabase-js infiere una forma distinta a la de un tipo `Fila*` (por ejemplo, un arreglo donde se esperaba un objeto), ajustar el tipo `Fila*` y su test. No castear con `as`.

- [ ] **Paso 13: Commit**

```bash
git add src/lib
git commit -m "feat: agregar la capa de datos públicos con caché por tags

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Tarea 5: Esqueleto de la localidad y base de View Transitions

Rutas `/[localidad]/…` con encabezado, navegación inferior, páginas de "no encontrado" y de error, la redirección de `/` a `/totoras` y la base de animaciones entre páginas.

**Antes de escribir código:** leer en `node_modules/next/dist/docs/01-app/`: `02-guides/view-transitions.md`, `02-guides/adopting-partial-prefetching.md` (sección "Move URL data behind Suspense"), `03-api-reference/03-file-conventions/error.md` y `03-api-reference/04-functions/generate-static-params.md`. Cargar la skill `vercel-react-view-transitions`.

Puntos verificados en Next 16.4.6 que esta tarea aplica:
- Con `partialPrefetching`, `params` se lee **dentro de `<Suspense>`**: la página pasa la promesa a un hijo async.
- Con Cache Components, `generateStaticParams` no puede devolver `[]` (error de build) y `dynamicParams` no existe.
- `error.tsx` recibe `{ error: unknown; retry: () => void }` (`reset` quedó desaconsejado).
- `<ViewTransition>` se importa de `react` y no necesita ningún flag. `<Link transitionTypes={[...]}>` pone el tipo de la transición. El `<ViewTransition>` de página va en cada `page.tsx`, nunca en un layout.
- `redirect()` en una página estática responde 200 con una redirección del lado del cliente; para `/` se usa `redirects()` de `next.config.ts` (307).

**Archivos:**
- Crear: `src/lib/dominio/navegacion.ts` (+ `navegacion.test.ts`)
- Crear: `src/componentes/navegacion-localidad.tsx`, `src/componentes/transicion-pagina.tsx`, `src/componentes/esqueleto.tsx`, `src/componentes/estado-vacio.tsx`
- Crear: `src/app/[localidad]/layout.tsx`, `src/app/[localidad]/page.tsx`, `src/app/[localidad]/not-found.tsx`, `src/app/[localidad]/error.tsx`
- Crear: `src/app/not-found.tsx`, `src/app/global-error.tsx`
- Borrar: `src/app/page.tsx`
- Modificar: `src/lib/config/app.ts`, `next.config.ts`, `src/app/layout.tsx`, `src/app/globals.css`, `e2e/smoke.spec.ts`

**Interfaces:**
- Consume: `obtenerLocalidad`, `obtenerLocalidadOFallar`, `listarSlugsLocalidades` (tarea 4), `esSlugValido` (tarea 4).
- Produce:
  - `LOCALIDAD_POR_DEFECTO = 'totoras'` en `@/lib/config/app`.
  - `SECCIONES`, `type Seccion = '' | 'guardias' | 'conductores' | 'viajes' | 'tarifas'`, `rutaSeccion(localidad, seccion)`, `seccionActiva(ruta, localidad): Seccion | null` en `@/lib/dominio/navegacion`.
  - `<TransicionPagina>`, `HACIA_ADELANTE` y `HACIA_ATRAS` (`string[]` para `transitionTypes`) en `@/componentes/transicion-pagina`.
  - `<Esqueleto className />` y `<EstadoVacio titulo>{children}</EstadoVacio>`.
  - Clases CSS de transición: `nav-forward`, `nav-back`, `morph`, `aparecer`, `desaparecer`.

- [ ] **Paso 1: Test de la navegación**

Crear `src/lib/dominio/navegacion.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { rutaSeccion, seccionActiva } from './navegacion'

describe('seccionActiva', () => {
  it.each([
    ['/totoras', ''],
    ['/totoras/', ''],
    ['/totoras/guardias', 'guardias'],
    ['/totoras/conductores', 'conductores'],
    ['/totoras/conductores/ana-perez', 'conductores'],
    ['/totoras/viajes', 'viajes'],
    ['/totoras/tarifas', 'tarifas'],
  ])('%s → "%s"', (ruta, esperada) => {
    expect(seccionActiva(ruta, 'totoras')).toBe(esperada)
  })

  it('devuelve null fuera de las secciones o de la localidad', () => {
    expect(seccionActiva('/totoras/otra-cosa', 'totoras')).toBeNull()
    expect(seccionActiva('/rosario/guardias', 'totoras')).toBeNull()
  })
})

describe('rutaSeccion', () => {
  it('arma la ruta de cada sección', () => {
    expect(rutaSeccion('totoras', '')).toBe('/totoras')
    expect(rutaSeccion('totoras', 'viajes')).toBe('/totoras/viajes')
  })
})
```

Correr: `pnpm test src/lib/dominio/navegacion.test.ts`
Esperado: FAIL, no existe `./navegacion`.

- [ ] **Paso 2: Implementar la navegación**

Crear `src/lib/dominio/navegacion.ts`:

```ts
export const SECCIONES = [
  { segmento: '', etiqueta: 'Inicio' },
  { segmento: 'guardias', etiqueta: 'Guardias' },
  { segmento: 'conductores', etiqueta: 'Conductores' },
  { segmento: 'viajes', etiqueta: 'Viajes' },
  { segmento: 'tarifas', etiqueta: 'Tarifas' },
] as const

export type Seccion = (typeof SECCIONES)[number]['segmento']

export function rutaSeccion(localidad: string, seccion: Seccion): string {
  return seccion ? `/${localidad}/${seccion}` : `/${localidad}`
}

/** Sección de la navegación inferior que corresponde a una ruta. Un perfil cuenta como "conductores". */
export function seccionActiva(ruta: string, localidad: string): Seccion | null {
  const partes = ruta.split('/').filter((parte) => parte.length > 0)
  if (partes[0] !== localidad) return null
  const segmento = partes[1] ?? ''
  return SECCIONES.find((seccion) => seccion.segmento === segmento)?.segmento ?? null
}
```

Correr: `pnpm test src/lib/dominio/navegacion.test.ts`
Esperado: PASS, 9 tests.

- [ ] **Paso 3: Localidad por defecto y redirección de `/`**

En `src/lib/config/app.ts`, agregar al final:

```ts
/** Mientras exista una sola localidad, `/` redirige acá (spec, sección 6). */
export const LOCALIDAD_POR_DEFECTO = 'totoras'
```

Reemplazar `next.config.ts` completo:

```ts
import type { NextConfig } from 'next'
import { LOCALIDAD_POR_DEFECTO } from './src/lib/config/app'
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
  async redirects() {
    // Temporal (307): cuando haya más localidades, `/` va a ser un selector.
    return [{ source: '/', destination: `/${LOCALIDAD_POR_DEFECTO}`, permanent: false }]
  },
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

Borrar la portada provisoria:

```bash
git rm src/app/page.tsx
```

- [ ] **Paso 4: Título por página en el layout raíz**

En `src/app/layout.tsx`, reemplazar el objeto `metadata` por:

```tsx
export const metadata: Metadata = {
  title: { default: NOMBRE_APP, template: `%s · ${NOMBRE_APP}` },
  description: 'Remises, guardias y viajes compartidos de tu pueblo.',
  applicationName: NOMBRE_APP,
}
```

- [ ] **Paso 5: Componentes base**

Crear `src/componentes/esqueleto.tsx`:

```tsx
/** Bloque de carga. Darle el mismo tamaño que el contenido que reemplaza (evita saltos de layout). */
export function Esqueleto({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-black/5 ${className}`} />
}
```

Crear `src/componentes/estado-vacio.tsx`:

```tsx
export function EstadoVacio({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-black/15 p-4 text-center">
      <p className="font-medium">{titulo}</p>
      {children ? <div className="mt-1 text-sm opacity-80">{children}</div> : null}
    </div>
  )
}
```

Crear `src/componentes/transicion-pagina.tsx`:

```tsx
import { ViewTransition } from 'react'

/** Tipos para <Link transitionTypes>. Solo para navegación jerárquica: lista → detalle (adelante) y vuelta (atrás). */
export const HACIA_ADELANTE = ['nav-forward']
export const HACIA_ATRAS = ['nav-back']

/**
 * Deslizamiento direccional entre páginas (spec 10.2). Va en cada page.tsx, nunca en un layout:
 * los layouts persisten entre navegaciones y ahí enter/exit no se disparan.
 * Sin tipo (navegación lateral entre secciones) no anima: default="none".
 */
export function TransicionPagina({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
      exit={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
      default="none"
    >
      <div>{children}</div>
    </ViewTransition>
  )
}
```

Crear `src/componentes/navegacion-localidad.tsx`:

```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { rutaSeccion, SECCIONES, seccionActiva } from '@/lib/dominio/navegacion'

/** Navegación inferior, al alcance del pulgar (mobile first). */
export function NavegacionLocalidad({ localidad }: { localidad: string }) {
  const activa = seccionActiva(usePathname(), localidad)
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-black/10 bg-fondo pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {SECCIONES.map(({ segmento, etiqueta }) => (
          <li key={segmento || 'inicio'}>
            <Link
              href={rutaSeccion(localidad, segmento)}
              aria-current={activa === segmento ? 'page' : undefined}
              className="flex h-16 items-center justify-center text-sm aria-[current=page]:font-semibold aria-[current=page]:text-acento"
            >
              {etiqueta}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
```

- [ ] **Paso 6: Layout de la localidad**

Crear `src/app/[localidad]/layout.tsx`:

```tsx
import Link from 'next/link'
import { Suspense } from 'react'
import { NavegacionLocalidad } from '@/componentes/navegacion-localidad'
import { LOCALIDAD_POR_DEFECTO, NOMBRE_APP } from '@/lib/config/app'
import { listarSlugsLocalidades, obtenerLocalidad } from '@/lib/datos/localidades'
import { esSlugValido } from '@/lib/dominio/slug'

export async function generateStaticParams() {
  const slugs = await listarSlugsLocalidades()
  // Con Cache Components no se puede devolver una lista vacía (error de build).
  return (slugs.length > 0 ? slugs : [LOCALIDAD_POR_DEFECTO]).map((localidad) => ({ localidad }))
}

type PropsParams = Pick<LayoutProps<'/[localidad]'>, 'params'>

export default function LayoutLocalidad({ children, params }: LayoutProps<'/[localidad]'>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-fondo focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="flex h-14 items-center px-4">
        <Suspense fallback={<span className="font-semibold">{NOMBRE_APP}</span>}>
          <Marca params={params} />
        </Suspense>
      </header>
      <main id="contenido" className="flex-1 px-4 pb-28">
        {children}
      </main>
      <Suspense fallback={<div className="h-16" aria-hidden="true" />}>
        <Navegacion params={params} />
      </Suspense>
    </div>
  )
}

// El layout no llama a notFound(): si la localidad no existe, lo resuelve la página
// (y se muestra [localidad]/not-found.tsx dentro de este mismo layout).
async function Marca({ params }: PropsParams) {
  const { localidad: slug } = await params
  const localidad = esSlugValido(slug) ? await obtenerLocalidad(slug) : null
  if (!localidad) return <span className="font-semibold">{NOMBRE_APP}</span>
  return (
    <Link href={`/${localidad.slug}`} className="font-semibold">
      {NOMBRE_APP}
      <span className="font-normal opacity-70"> · {localidad.nombre}</span>
    </Link>
  )
}

async function Navegacion({ params }: PropsParams) {
  const { localidad: slug } = await params
  const localidad = esSlugValido(slug) ? await obtenerLocalidad(slug) : null
  return localidad ? <NavegacionLocalidad localidad={localidad.slug} /> : null
}
```

- [ ] **Paso 7: Inicio provisorio, no encontrado y errores**

Crear `src/app/[localidad]/page.tsx` (la tarea 6 lo completa):

```tsx
import { Suspense } from 'react'
import { Esqueleto } from '@/componentes/esqueleto'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'

export default function Inicio({ params }: PageProps<'/[localidad]'>) {
  return (
    <TransicionPagina>
      <Suspense fallback={<Esqueleto className="mt-4 h-8 w-56" />}>
        <ContenidoInicio params={params} />
      </Suspense>
    </TransicionPagina>
  )
}

async function ContenidoInicio({ params }: Pick<PageProps<'/[localidad]'>, 'params'>) {
  const { localidad: slug } = await params
  const localidad = await obtenerLocalidadOFallar(slug)
  return (
    <div className="flex flex-col gap-8 py-4">
      <h1 className="text-2xl font-semibold">Remises en {localidad.nombre}</h1>
    </div>
  )
}
```

Crear `src/app/[localidad]/not-found.tsx`:

```tsx
import Link from 'next/link'

export default function NoEncontrado() {
  return (
    <section className="py-10">
      <h1 className="text-xl font-semibold">No encontramos esta página</h1>
      <p className="mt-2">Puede que el enlace esté mal o que ese conductor ya no figure en el directorio.</p>
      <Link href="/" className="mt-4 inline-block underline">
        Volver al inicio
      </Link>
    </section>
  )
}
```

Crear `src/app/[localidad]/error.tsx`:

```tsx
'use client'

import Link from 'next/link'

// Nunca mostrar el error crudo (spec, sección 11): solo un mensaje y las acciones.
export default function ErrorLocalidad({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section role="alert" className="py-10">
      <h1 className="text-xl font-semibold">Algo salió mal</h1>
      <p className="mt-2">No pudimos cargar esta información. Probá de nuevo en unos segundos.</p>
      <div className="mt-4 flex gap-4">
        <button type="button" onClick={() => retry()} className="rounded-lg bg-acento px-4 py-2 text-white">
          Reintentar
        </button>
        <Link href="/" className="px-4 py-2 underline">
          Volver al inicio
        </Link>
      </div>
    </section>
  )
}
```

Crear `src/app/not-found.tsx`:

```tsx
import Link from 'next/link'

export default function NoEncontradoGlobal() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="text-xl font-semibold">No encontramos esta página</h1>
      <p className="mt-2">Revisá el enlace o volvé al inicio.</p>
      <Link href="/" className="mt-4 underline">
        Volver al inicio
      </Link>
    </main>
  )
}
```

Crear `src/app/global-error.tsx`:

```tsx
'use client'

import Link from 'next/link'
import { NOMBRE_APP } from '@/lib/config/app'

// Reemplaza al layout raíz: lleva su propio <html> y <body>, y no carga los estilos globales.
export default function ErrorGlobal({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-AR">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0 }}>
        <title>{`Error · ${NOMBRE_APP}`}</title>
        <main style={{ maxWidth: '28rem', margin: '0 auto', padding: '2.5rem 1.5rem' }}>
          <h1>Algo salió mal</h1>
          <p>No pudimos cargar la aplicación. Probá de nuevo en unos segundos.</p>
          <p style={{ display: 'flex', gap: '1rem' }}>
            <button type="button" onClick={() => retry()}>
              Reintentar
            </button>
            <Link href="/">Volver al inicio</Link>
          </p>
        </main>
      </body>
    </html>
  )
}
```

- [ ] **Paso 8: CSS de las View Transitions**

En `src/app/globals.css`, agregar **antes** del bloque `@media (prefers-reduced-motion: reduce)` (así ese bloque sigue ganando):

```css
/*
 * View Transitions (spec 10.2). Solo transform y opacity, de 150 a 300 ms.
 * <ViewTransition> asigna las clases (enter/exit/share) y <Link transitionTypes> pone el tipo.
 */
::view-transition {
  /* Ninguna animación bloquea la interacción. */
  pointer-events: none;
}

@keyframes vt-desvanecer {
  to {
    opacity: 0;
  }
}

@keyframes vt-aparecer {
  from {
    opacity: 0;
  }
}

@keyframes vt-deslizar-salida {
  to {
    transform: translateX(calc(var(--vt-desplazamiento) * -1));
  }
}

@keyframes vt-deslizar-entrada {
  from {
    transform: translateX(var(--vt-desplazamiento));
  }
}

@keyframes vt-subir {
  from {
    transform: translateY(8px);
  }
}

/* Navegación jerárquica: adelante entra desde la derecha; atrás, desde la izquierda. */
::view-transition-old(.nav-forward),
::view-transition-new(.nav-forward) {
  --vt-desplazamiento: 48px;
}

::view-transition-old(.nav-back),
::view-transition-new(.nav-back) {
  --vt-desplazamiento: -48px;
}

::view-transition-old(.nav-forward),
::view-transition-old(.nav-back) {
  animation:
    var(--duracion-rapida) var(--curva-entrada) both vt-desvanecer,
    var(--duracion-media) var(--curva-salida) both vt-deslizar-salida;
}

::view-transition-new(.nav-forward),
::view-transition-new(.nav-back) {
  animation:
    var(--duracion-media) var(--curva-salida) both vt-aparecer,
    var(--duracion-media) var(--curva-salida) both vt-deslizar-entrada;
}

/* Elemento compartido: la foto del conductor, de la tarjeta al perfil. */
::view-transition-group(.morph) {
  animation-duration: var(--duracion-lenta);
  animation-timing-function: var(--curva-salida);
}

/* Altas y bajas en listas, y contenido que llega después de un esqueleto. */
::view-transition-new(.aparecer) {
  animation:
    var(--duracion-media) var(--curva-salida) both vt-aparecer,
    var(--duracion-media) var(--curva-salida) both vt-subir;
}

::view-transition-old(.desaparecer) {
  animation: var(--duracion-rapida) var(--curva-entrada) both vt-desvanecer;
}
```

- [ ] **Paso 9: Actualizar el smoke test**

Reemplazar `e2e/smoke.spec.ts` completo:

```ts
import { expect, test } from '@playwright/test'

test('la portada redirige a la localidad y responde con las cabeceras de seguridad', async ({ page }) => {
  const respuesta = await page.goto('/')
  await expect(page).toHaveURL(/\/totoras$/)
  expect(respuesta?.status()).toBe(200)

  const cabeceras = respuesta?.headers() ?? {}
  expect(cabeceras['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(cabeceras['content-security-policy']).toContain("object-src 'none'")
  expect(cabeceras['x-content-type-options']).toBe('nosniff')
  expect(cabeceras['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(cabeceras['x-powered-by']).toBeUndefined()
})

test('la CSP no bloquea los scripts de Next ni la conexión a Supabase', async ({ page }) => {
  const violaciones: string[] = []
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' && mensaje.text().includes('Content Security Policy')) {
      violaciones.push(mensaje.text())
    }
  })

  await page.goto('/totoras')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForLoadState('networkidle')

  expect(violaciones).toEqual([])
})

test('una localidad que no existe muestra "no encontrado"', async ({ page }) => {
  await page.goto('/no-existe')
  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible()
})
```

- [ ] **Paso 10: Verificar con un build local**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
```

Esperado:
- Sin errores de lint, tipos ni tests.
- El build termina. En la tabla de rutas, `/[localidad]` aparece prerenderizada con `/totoras`. Si el build falla con "encountered uncached data", "runtime data" o "URL data during prerendering", hay una lectura de `params` o un dato sin caché fuera de `<Suspense>`: corregirlo, no agregar `instant = false`.

Probar el servidor de producción con `curl` (no hace falta navegador):

```bash
pnpm start --port 3100 &
sleep 3
curl -sI http://localhost:3100/ | grep -iE '^(HTTP|location)'
curl -s http://localhost:3100/totoras | grep -o 'Remises en' | head -1
curl -s http://localhost:3100/no-existe | grep -o 'No encontramos esta página' | head -1
kill %1
```

Esperado: `HTTP/1.1 307` con `location: /totoras`, y los dos textos encontrados.

- [ ] **Paso 11: Commit y CI**

```bash
git add -A src next.config.ts e2e/smoke.spec.ts
git commit -m "feat: agregar el esqueleto de la localidad, la navegación y la base de View Transitions

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: los 3 checks en verde (el E2E corre los 3 smoke tests).

---

### Tarea 6: Inicio — De guardia ahora

**Decisión (cambia la spec, sección 5):** la spec decía que el caché del inicio vence en el próximo cambio de turno. En Next 16 `cacheLife` revalida en segundo plano (*stale-while-revalidate*): la primera visita después del cambio vería el turno anterior. Por eso el turno vigente se calcula **en cada request** dentro de `<Suspense>` (`ahoraEnServidor()`), sobre turnos cacheados con el tag `guardias:{localidad}`. El resto de la página sigue en el caché.

**Archivos:**
- Crear: `src/lib/dominio/guardias.ts` (+ `guardias.test.ts`)
- Crear: `src/componentes/avatar-conductor.tsx`, `src/componentes/botones-contacto.tsx`
- Crear: `src/app/[localidad]/guardia-ahora.tsx`
- Crear: `e2e/sitio-publico.spec.ts`
- Modificar: `src/app/[localidad]/page.tsx`, `docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md`

**Interfaces:**
- Consume: `obtenerTurnos`, `ahoraEnServidor` (tarea 4), `turnoActual`, `siguienteTurno`, `rangoTurno` (`@/lib/dominio/turnos`), `mensajeContacto`, `numeroWhatsApp`, `linkLlamada`, `linkWhatsApp` (`@/lib/dominio/contacto`), `formatearTelefono` (`@/lib/dominio/telefono`), `horaCorta` (`@/lib/dominio/formato`), `HACIA_ADELANTE` (tarea 5).
- Produce:
  - `etiquetaFranja(franja: Franja): 'Día' | 'Noche'`, `buscarTurno<T extends Turno>(turnos, turno): T | null` en `@/lib/dominio/guardias`.
  - `<AvatarConductor nombre fotoPath tamano?: 'chico' | 'grande' idTransicion? />`: con `idTransicion`, la foto es elemento compartido (`foto-conductor-{id}`, clase `morph`).
  - `<BotonesContacto nombre telefono whatsapp mensaje />`: links "Llamar a {nombre}" y "WhatsApp a {nombre}" (este último solo si hay número de WhatsApp).
  - `<GuardiaAhora localidad />` (async, va dentro de `<Suspense>`).

- [ ] **Paso 1: Tests de las guardias**

Crear `src/lib/dominio/guardias.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { buscarTurno, etiquetaFranja } from './guardias'

describe('etiquetaFranja', () => {
  it('nombra cada franja', () => {
    expect(etiquetaFranja('dia')).toBe('Día')
    expect(etiquetaFranja('noche')).toBe('Noche')
  })
})

describe('buscarTurno', () => {
  const turnos = [
    { fecha: '2026-12-01', franja: 'dia' as const, nombre: 'Ana' },
    { fecha: '2026-12-01', franja: 'noche' as const, nombre: 'Bruno' },
  ]

  it('encuentra el turno por fecha y franja', () => {
    expect(buscarTurno(turnos, { fecha: '2026-12-01', franja: 'noche' })?.nombre).toBe('Bruno')
  })

  it('devuelve null si el turno no está cargado', () => {
    expect(buscarTurno(turnos, { fecha: '2026-12-02', franja: 'dia' })).toBeNull()
  })
})
```

Correr: `pnpm test src/lib/dominio/guardias.test.ts`
Esperado: FAIL, no existe `./guardias`.

- [ ] **Paso 2: Implementar las guardias**

Crear `src/lib/dominio/guardias.ts`:

```ts
import type { Franja, Turno } from './turnos'

export function etiquetaFranja(franja: Franja): 'Día' | 'Noche' {
  return franja === 'dia' ? 'Día' : 'Noche'
}

export function buscarTurno<T extends Turno>(turnos: readonly T[], turno: Turno): T | null {
  return turnos.find((t) => t.fecha === turno.fecha && t.franja === turno.franja) ?? null
}
```

Correr: `pnpm test src/lib/dominio/guardias.test.ts`
Esperado: PASS, 3 tests.

- [ ] **Paso 3: Avatar y botones de contacto**

Crear `src/componentes/avatar-conductor.tsx`:

```tsx
import Image from 'next/image'
import { ViewTransition } from 'react'
import { urlPublicaFoto } from '@/lib/datos/fotos'
import { iniciales } from '@/lib/dominio/formato'
import { envPublico } from '@/lib/env'

const TAMANOS = {
  chico: { px: 48, clase: 'size-12 text-base' },
  grande: { px: 96, clase: 'size-24 text-2xl' },
} as const

/**
 * Foto del conductor o sus iniciales.
 * `idTransicion` la convierte en elemento compartido entre la tarjeta del directorio y el perfil (spec 10.2).
 * Pasarlo SOLO ahí: dos elementos con el mismo nombre en la misma página rompen la transición.
 * `unoptimized`: las fotos ya se suben reducidas a ~512 px en WebP (spec, sección 12).
 */
export function AvatarConductor({
  nombre,
  fotoPath,
  tamano = 'chico',
  idTransicion,
}: {
  nombre: string
  fotoPath: string | null
  tamano?: keyof typeof TAMANOS
  idTransicion?: string
}) {
  const { px, clase } = TAMANOS[tamano]
  const contenido = fotoPath ? (
    <Image
      src={urlPublicaFoto(envPublico().NEXT_PUBLIC_SUPABASE_URL, fotoPath)}
      alt=""
      width={px}
      height={px}
      unoptimized
      className={`${clase} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`${clase} flex shrink-0 items-center justify-center rounded-full bg-acento/10 font-semibold text-texto`}
    >
      {iniciales(nombre)}
    </span>
  )
  if (!idTransicion) return contenido
  return (
    <ViewTransition name={`foto-conductor-${idTransicion}`} share="morph" default="none">
      {contenido}
    </ViewTransition>
  )
}
```

Crear `src/componentes/botones-contacto.tsx`:

```tsx
import { linkLlamada, linkWhatsApp, numeroWhatsApp } from '@/lib/dominio/contacto'

/** Llamar y WhatsApp con un toque (spec 8.6). Sirve en Server y en Client Components. */
export function BotonesContacto({
  nombre,
  telefono,
  whatsapp,
  mensaje,
}: {
  nombre: string
  telefono: string
  whatsapp: string | null
  mensaje: string
}) {
  const numero = numeroWhatsApp({ telefono, whatsapp })
  return (
    <div className="flex gap-2">
      <a
        href={linkLlamada(telefono)}
        className="flex h-11 flex-1 items-center justify-center rounded-lg bg-acento px-4 font-medium text-white"
      >
        Llamar<span className="sr-only"> a {nombre}</span>
      </a>
      {numero ? (
        <a
          href={linkWhatsApp(numero, mensaje)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 flex-1 items-center justify-center rounded-lg border border-acento px-4 font-medium text-acento"
        >
          WhatsApp<span className="sr-only"> a {nombre}</span>
        </a>
      ) : null}
    </div>
  )
}
```

- [ ] **Paso 4: Componente "De guardia ahora"**

Crear `src/app/[localidad]/guardia-ahora.tsx`:

```tsx
import Link from 'next/link'
import { AvatarConductor } from '@/componentes/avatar-conductor'
import { BotonesContacto } from '@/componentes/botones-contacto'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { HACIA_ADELANTE } from '@/componentes/transicion-pagina'
import { NOMBRE_APP } from '@/lib/config/app'
import { obtenerTurnos } from '@/lib/datos/guardias'
import type { Localidad } from '@/lib/datos/tipos'
import { mensajeContacto } from '@/lib/dominio/contacto'
import { horaCorta } from '@/lib/dominio/formato'
import { buscarTurno, etiquetaFranja } from '@/lib/dominio/guardias'
import { formatearTelefono } from '@/lib/dominio/telefono'
import { rangoTurno, siguienteTurno, turnoActual } from '@/lib/dominio/turnos'
import { ahoraEnServidor } from '@/lib/tiempo'

/**
 * Turno vigente (spec 8.1), calculado en cada request con la hora local de la localidad
 * sobre turnos cacheados: cambia justo a la hora del cambio de turno. Va dentro de <Suspense>.
 */
export async function GuardiaAhora({ localidad }: { localidad: Localidad }) {
  const ahora = await ahoraEnServidor()
  const turno = turnoActual(ahora, localidad.config)
  const siguiente = siguienteTurno(turno)
  const turnos = await obtenerTurnos({ id: localidad.id, slug: localidad.slug }, turno.fecha, siguiente.fecha)
  const actual = buscarTurno(turnos, turno)
  const proximo = buscarTurno(turnos, siguiente)

  const zona = localidad.config.zonaHoraria
  const { inicio, fin } = rangoTurno(turno, localidad.config)
  const franja = `Turno ${etiquetaFranja(turno.franja).toLowerCase()}, de ${horaCorta(inicio, zona)} a ${horaCorta(fin, zona)}`

  if (!actual) {
    return (
      <EstadoVacio titulo="No hay guardia cargada para este turno">
        <p>{franja}. Mirá quién está disponible ahora.</p>
      </EstadoVacio>
    )
  }

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <p className="text-sm opacity-80">{franja}</p>
      <div className="flex items-center gap-3">
        <AvatarConductor nombre={actual.nombre} fotoPath={actual.fotoPath} />
        <div className="min-w-0">
          <p className="text-lg font-semibold">
            {actual.slug ? (
              <Link href={`/${localidad.slug}/conductores/${actual.slug}`} transitionTypes={HACIA_ADELANTE}>
                {actual.nombre}
              </Link>
            ) : (
              actual.nombre
            )}
          </p>
          <p className="text-sm">{formatearTelefono(actual.telefono)}</p>
        </div>
      </div>
      <BotonesContacto
        nombre={actual.nombre}
        telefono={actual.telefono}
        whatsapp={actual.whatsapp}
        mensaje={mensajeContacto({ nombreConductor: actual.nombre, nombreApp: NOMBRE_APP })}
      />
      {proximo ? (
        <p className="text-sm opacity-80">
          Después: {proximo.nombre} (turno {etiquetaFranja(siguiente.franja).toLowerCase()})
        </p>
      ) : null}
    </article>
  )
}
```

- [ ] **Paso 5: Inicio con la guardia**

Reemplazar `src/app/[localidad]/page.tsx` completo:

```tsx
import { Suspense, ViewTransition } from 'react'
import { Esqueleto } from '@/componentes/esqueleto'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { GuardiaAhora } from './guardia-ahora'

export default function Inicio({ params }: PageProps<'/[localidad]'>) {
  return (
    <TransicionPagina>
      <Suspense fallback={<Esqueleto className="mt-4 h-8 w-56" />}>
        <ContenidoInicio params={params} />
      </Suspense>
    </TransicionPagina>
  )
}

async function ContenidoInicio({ params }: Pick<PageProps<'/[localidad]'>, 'params'>) {
  const { localidad: slug } = await params
  const localidad = await obtenerLocalidadOFallar(slug)
  return (
    <div className="flex flex-col gap-8 py-4">
      <h1 className="text-2xl font-semibold">Remises en {localidad.nombre}</h1>

      <section aria-labelledby="titulo-guardia" className="flex flex-col gap-3">
        <h2 id="titulo-guardia" className="text-lg font-semibold">
          De guardia ahora
        </h2>
        {/* La guardia depende de la hora: es un hueco dinámico. El esqueleto se va y el contenido aparece. */}
        <Suspense
          fallback={
            <ViewTransition exit="desaparecer">
              <Esqueleto className="h-44" />
            </ViewTransition>
          }
        >
          <ViewTransition enter="aparecer" default="none">
            <GuardiaAhora localidad={localidad} />
          </ViewTransition>
        </Suspense>
      </section>
    </div>
  )
}
```

- [ ] **Paso 6: E2E del inicio**

Crear `e2e/sitio-publico.spec.ts`:

```ts
import { expect, test } from '@playwright/test'

// Corre contra el proyecto de desarrollo con los datos ficticios de supabase/seed.sql (CI los vuelve a cargar).

test('el inicio muestra quién está de guardia ahora, con su teléfono', async ({ page }) => {
  await page.goto('/totoras')
  await expect(page.getByRole('heading', { level: 1, name: 'Remises en Totoras' })).toBeVisible()

  const guardia = page.getByRole('region', { name: 'De guardia ahora' })
  await expect(guardia.getByText(/^Turno (día|noche), de \d{2}:\d{2} a \d{2}:\d{2}$/)).toBeVisible()
  await expect(guardia.getByRole('link', { name: /^Llamar a / })).toHaveAttribute('href', /^tel:\+549\d{10}$/)
})
```

- [ ] **Paso 7: Actualizar la spec**

En `docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md`, sección 5, reemplazar el bullet que empieza con `- **Turno actual:**` por:

```markdown
- **Turno actual:** se calcula en el servidor en cada request, con la hora local de la localidad (sección 8.1), sobre los turnos cacheados (tag `guardias:{localidad}`). Es un hueco dinámico dentro de la página cacheada, así que cambia justo a la hora del cambio de turno. Un caché que venciera en el cambio de turno no alcanza: `cacheLife` revalida en segundo plano y la primera visita después del cambio vería el turno anterior.
```

- [ ] **Paso 8: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
pnpm start --port 3100 &
sleep 3
curl -s http://localhost:3100/totoras | grep -oE 'Turno (día|noche), de [0-9]{2}:[0-9]{2} a [0-9]{2}:[0-9]{2}' | head -1
curl -s http://localhost:3100/totoras | grep -oE 'href="tel:\+549[0-9]{10}"' | head -1
kill %1
```

Esperado: todo en verde, el texto del turno y un `href="tel:+549…"`.

- [ ] **Paso 9: Commit y CI**

```bash
git add src e2e docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md
git commit -m "feat: mostrar en el inicio quién está de guardia ahora

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: 3 checks en verde (4 tests E2E).

---

### Tarea 7: Disponibles ahora, en tiempo real

El servidor manda el estado inicial (cacheado) y el cliente se suscribe a los cambios de `disponibilidades` de la localidad con Realtime. Al conectarse vuelve a consultar, para no perder lo que cambió entre el render y la suscripción. Un temporizador saca de la lista a quien llega a su `hasta`, porque el vencimiento por tiempo no genera eventos. Si se cae la conexión, muestra "Reconectando…" y refresca cada 30 s (spec, sección 11).

**Hallazgo que resuelve esta tarea:** Realtime no aplica RLS a los DELETE y, sin `REPLICA IDENTITY FULL`, el evento solo trae la clave primaria. Entonces el filtro `localidad_id=eq.<uuid>` descarta los DELETE y quien apaga su disponibilidad seguiría figurando. La migración de esta tarea manda la fila completa (la tabla no tiene datos privados).

**Archivos:**
- Crear: `supabase/migrations/<timestamp>_realtime_disponibilidades.sql` (con `supabase migration new`), `supabase/tests/07_realtime_test.sql`
- Crear: `src/lib/dominio/disponibles.ts` (+ `disponibles.test.ts`)
- Crear: `src/componentes/disponibles-ahora.tsx`, `src/app/[localidad]/disponibles.tsx`
- Crear: `scripts/e2e-disponibilidad.mjs`, `e2e/tiempo-real.spec.ts`
- Modificar: `src/app/[localidad]/page.tsx`

**Interfaces:**
- Consume: `listarConductores`, `listarDisponibilidades`, `resumirConductor`, `aDisponibilidad` (tarea 4), `estaDisponible` (`@/lib/dominio/disponibilidad`), `crearClienteNavegador` (`@/lib/supabase/navegador`), `AvatarConductor`, `BotonesContacto` (tarea 6), `HACIA_ADELANTE`, `EstadoVacio` (tarea 5), `conectarDesarrollo` (tarea 1).
- Produce:
  - En `@/lib/dominio/disponibles`: `type MapaDisponibles = Readonly<Record<string, string>>` (conductorId → hasta ISO), `type CambioDisponibilidad`, `type EventoRealtime`, `mapaDesde(disponibilidades)`, `interpretarEvento(evento)`, `aplicarCambio(mapa, cambio)`, `idsVigentes(mapa, ahoraMs)`, `msHastaProximoVencimiento(mapa, ahoraMs)`.
  - `<DisponiblesAhora localidadId localidadSlug zonaHoraria conductores iniciales />` (cliente): `<section>` con nombre accesible "Disponibles ahora" y `data-conexion="conectando" | "conectado" | "reconectando"`.
  - `<Disponibles localidad />` (servidor).

- [ ] **Paso 1: Migración y test pgTAP**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm exec supabase migration new realtime_disponibilidades
```

Esperado: crea `supabase/migrations/<timestamp>_realtime_disponibilidades.sql` vacío (solo crea el archivo, no usa Docker). Escribir en él:

```sql
-- =====================================================================
-- transporte · Realtime de disponibilidades
-- Sin REPLICA IDENTITY FULL, el DELETE solo trae la clave primaria y el
-- filtro "localidad_id=eq.<uuid>" de Realtime lo descarta: quien apaga su
-- disponibilidad seguiría figurando hasta recargar la página.
-- La tabla no tiene datos privados (conductor_id, localidad_id, hasta,
-- updated_at). Realtime no aplica RLS a los DELETE, así que esos eventos
-- también llegan por conductores ocultos: el cliente los ignora porque no
-- están en su lista.
-- =====================================================================

alter table public.disponibilidades replica identity full;
```

Crear `supabase/tests/07_realtime_test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select is(
  (select relreplident::text from pg_class where oid = 'public.disponibilidades'::regclass),
  'f',
  'disponibilidades manda la fila completa en los DELETE (Realtime puede filtrarlos por localidad)'
);

select ok(
  exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'disponibilidades'
  ),
  'disponibilidades está publicada en Realtime'
);

select is(
  (select count(*)::int from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public'),
  1,
  'ninguna otra tabla de public se publica en Realtime'
);

select * from finish();
rollback;
```

```bash
pnpm db:test 07
```

Esperado: `✗ 07_realtime_test.sql` (el primer test falla: la migración todavía no se aplicó). Después:

```bash
pnpm db:push --dry-run
pnpm db:push --yes
pnpm db:test
pnpm db:advisors
pnpm db:types
git diff --stat src/lib/supabase/database.types.ts
```

Esperado: `db:push` aplica solo `realtime_disponibilidades`; `116 tests en verde, 0 archivo(s) con fallas.`; advisors sin WARN ni ERROR; los tipos no cambian.

- [ ] **Paso 2: Tests del estado de disponibles**

Crear `src/lib/dominio/disponibles.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { aplicarCambio, idsVigentes, interpretarEvento, mapaDesde, msHastaProximoVencimiento } from './disponibles'

const A = '2026-12-01T15:00:00.000Z'
const B = '2026-12-01T17:00:00.000Z'
const MEDIODIA = Date.parse('2026-12-01T14:00:00.000Z')

describe('mapaDesde', () => {
  it('arma conductorId → hasta', () => {
    expect(mapaDesde([{ conductorId: 'c1', hasta: A }])).toEqual({ c1: A })
  })
})

describe('interpretarEvento', () => {
  it('un INSERT o un UPDATE es un alta con su "hasta"', () => {
    expect(interpretarEvento({ eventType: 'INSERT', new: { conductor_id: 'c1', hasta: A }, old: {} })).toEqual({
      tipo: 'alta',
      conductorId: 'c1',
      hasta: A,
    })
    expect(interpretarEvento({ eventType: 'UPDATE', new: { conductor_id: 'c1', hasta: B }, old: {} })).toEqual({
      tipo: 'alta',
      conductorId: 'c1',
      hasta: B,
    })
  })

  it('un DELETE es una baja con el id de la fila vieja', () => {
    expect(interpretarEvento({ eventType: 'DELETE', new: {}, old: { conductor_id: 'c1' } })).toEqual({
      tipo: 'baja',
      conductorId: 'c1',
    })
  })

  it('ignora eventos incompletos o desconocidos', () => {
    expect(interpretarEvento({ eventType: 'DELETE', new: {}, old: {} })).toBeNull()
    expect(interpretarEvento({ eventType: 'INSERT', new: { conductor_id: 'c1', hasta: 'mañana' }, old: {} })).toBeNull()
    expect(interpretarEvento({ eventType: 'INSERT', new: { hasta: A }, old: {} })).toBeNull()
    expect(interpretarEvento({ eventType: 'TRUNCATE', new: {}, old: {} })).toBeNull()
  })
})

describe('aplicarCambio', () => {
  it('un alta agrega o reemplaza', () => {
    expect(aplicarCambio({ c1: A }, { tipo: 'alta', conductorId: 'c1', hasta: B })).toEqual({ c1: B })
    expect(aplicarCambio({ c1: A }, { tipo: 'alta', conductorId: 'c2', hasta: B })).toEqual({ c1: A, c2: B })
  })

  it('una baja saca al conductor', () => {
    expect(aplicarCambio({ c1: A, c2: B }, { tipo: 'baja', conductorId: 'c1' })).toEqual({ c2: B })
  })

  it('una baja de alguien que no está devuelve el mismo mapa', () => {
    const mapa = { c1: A }
    expect(aplicarCambio(mapa, { tipo: 'baja', conductorId: 'c9' })).toBe(mapa)
  })
})

describe('idsVigentes', () => {
  it('deja solo a quien sigue disponible en ese momento', () => {
    expect(idsVigentes({ c1: A, c2: B }, MEDIODIA)).toEqual(['c1', 'c2'])
    expect(idsVigentes({ c1: A, c2: B }, Date.parse(A))).toEqual(['c2'])
  })
})

describe('msHastaProximoVencimiento', () => {
  it('devuelve cuánto falta para el vencimiento más cercano', () => {
    expect(msHastaProximoVencimiento({ c1: A, c2: B }, MEDIODIA)).toBe(60 * 60 * 1000)
  })

  it('devuelve null si no queda ningún vencimiento futuro', () => {
    expect(msHastaProximoVencimiento({ c1: A }, Date.parse(B))).toBeNull()
    expect(msHastaProximoVencimiento({}, MEDIODIA)).toBeNull()
  })
})
```

Correr: `pnpm test src/lib/dominio/disponibles.test.ts`
Esperado: FAIL, no existe `./disponibles`.

- [ ] **Paso 3: Implementar el estado de disponibles**

Crear `src/lib/dominio/disponibles.ts`:

```ts
import { estaDisponible } from './disponibilidad'

/** conductorId → hasta (ISO). Estado de "Disponibles ahora" en el navegador. */
export type MapaDisponibles = Readonly<Record<string, string>>

export type CambioDisponibilidad =
  | { tipo: 'alta'; conductorId: string; hasta: string }
  | { tipo: 'baja'; conductorId: string }

/** Lo que usamos de un evento postgres_changes de Realtime. */
export type EventoRealtime = { eventType: string; new: Record<string, unknown>; old: Record<string, unknown> }

export function mapaDesde(disponibilidades: readonly { conductorId: string; hasta: string }[]): MapaDisponibles {
  return Object.fromEntries(disponibilidades.map((d) => [d.conductorId, d.hasta]))
}

function textoNoVacio(valor: unknown): string | null {
  return typeof valor === 'string' && valor.length > 0 ? valor : null
}

export function interpretarEvento(evento: EventoRealtime): CambioDisponibilidad | null {
  if (evento.eventType === 'DELETE') {
    const conductorId = textoNoVacio(evento.old.conductor_id)
    return conductorId ? { tipo: 'baja', conductorId } : null
  }
  if (evento.eventType === 'INSERT' || evento.eventType === 'UPDATE') {
    const conductorId = textoNoVacio(evento.new.conductor_id)
    const hasta = textoNoVacio(evento.new.hasta)
    if (!conductorId || !hasta || !Number.isFinite(Date.parse(hasta))) return null
    return { tipo: 'alta', conductorId, hasta }
  }
  return null
}

export function aplicarCambio(mapa: MapaDisponibles, cambio: CambioDisponibilidad): MapaDisponibles {
  if (cambio.tipo === 'alta') return { ...mapa, [cambio.conductorId]: cambio.hasta }
  if (!(cambio.conductorId in mapa)) return mapa
  return Object.fromEntries(Object.entries(mapa).filter(([conductorId]) => conductorId !== cambio.conductorId))
}

export function idsVigentes(mapa: MapaDisponibles, ahoraMs: number): string[] {
  const ahora = new Date(ahoraMs)
  return Object.entries(mapa)
    .filter(([, hasta]) => estaDisponible(hasta, ahora))
    .map(([conductorId]) => conductorId)
}

/** Milisegundos hasta el próximo vencimiento futuro, o null si no queda ninguno. */
export function msHastaProximoVencimiento(mapa: MapaDisponibles, ahoraMs: number): number | null {
  const futuros = Object.values(mapa)
    .map((hasta) => Date.parse(hasta))
    .filter((instante) => Number.isFinite(instante) && instante > ahoraMs)
  return futuros.length > 0 ? Math.min(...futuros) - ahoraMs : null
}
```

Correr: `pnpm test src/lib/dominio/disponibles.test.ts`
Esperado: PASS, 10 tests.

- [ ] **Paso 4: Componente de cliente**

Reglas de lint que aplican (`eslint-plugin-react-hooks` 7): no se puede leer la hora (`Date.now()`) durante el render ni llamar a `setState` sincrónicamente en el cuerpo de un efecto. Por eso la hora vive en estado y se actualiza desde un temporizador, y el estado se toca solo desde callbacks.

Crear `src/componentes/disponibles-ahora.tsx`:

```tsx
'use client'

import Link from 'next/link'
import { startTransition, useEffect, useMemo, useState, ViewTransition } from 'react'
import { AvatarConductor } from '@/componentes/avatar-conductor'
import { BotonesContacto } from '@/componentes/botones-contacto'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { HACIA_ADELANTE } from '@/componentes/transicion-pagina'
import { NOMBRE_APP } from '@/lib/config/app'
import { aDisponibilidad } from '@/lib/datos/mapeos'
import type { ConductorResumen, Disponibilidad } from '@/lib/datos/tipos'
import { mensajeContacto } from '@/lib/dominio/contacto'
import {
  aplicarCambio,
  idsVigentes,
  interpretarEvento,
  mapaDesde,
  msHastaProximoVencimiento,
  type MapaDisponibles,
} from '@/lib/dominio/disponibles'
import { horaCorta } from '@/lib/dominio/formato'
import { crearClienteNavegador } from '@/lib/supabase/navegador'

type Conexion = 'conectando' | 'conectado' | 'reconectando'

const REFRESCO_SIN_CONEXION_MS = 30_000
const MAXIMO_TEMPORIZADOR_MS = 2_147_483_647

type Props = {
  localidadId: string
  localidadSlug: string
  zonaHoraria: string
  /** Conductores visibles de la localidad: para mostrar a quien se marca disponible después del render. */
  conductores: ConductorResumen[]
  iniciales: Disponibilidad[]
}

export function DisponiblesAhora({ localidadId, localidadSlug, zonaHoraria, conductores, iniciales }: Props) {
  const [mapa, setMapa] = useState<MapaDisponibles>(() => mapaDesde(iniciales))
  // null hasta el primer tick: durante el render no se puede leer la hora.
  const [ahora, setAhora] = useState<number | null>(null)
  const [conexion, setConexion] = useState<Conexion>('conectando')
  const porId = useMemo(() => new Map(conductores.map((conductor) => [conductor.id, conductor])), [conductores])

  // Realtime (spec, sección 5). Los cambios entran con startTransition para que animen las altas y bajas.
  useEffect(() => {
    const supabase = crearClienteNavegador()
    let intervalo: ReturnType<typeof setInterval> | undefined

    async function refrescar() {
      const { data, error } = await supabase
        .from('disponibilidades')
        .select('conductor_id, hasta')
        .eq('localidad_id', localidadId)
        .gt('hasta', new Date().toISOString())
      if (error || !data) return
      startTransition(() => setMapa(mapaDesde(data.map(aDisponibilidad))))
    }

    const canal = supabase
      .channel(`disponibilidades:${localidadId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'disponibilidades', filter: `localidad_id=eq.${localidadId}` },
        (evento) => {
          const cambio = interpretarEvento(evento)
          if (cambio) startTransition(() => setMapa((actual) => aplicarCambio(actual, cambio)))
        },
      )
      .subscribe((estado) => {
        if (estado === 'SUBSCRIBED') {
          setConexion('conectado')
          clearInterval(intervalo)
          intervalo = undefined
          // Cubre lo que cambió entre el render del servidor (o la caída) y la suscripción.
          void refrescar()
        } else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') {
          setConexion('reconectando')
          intervalo ??= setInterval(() => void refrescar(), REFRESCO_SIN_CONEXION_MS)
        }
      })

    return () => {
      clearInterval(intervalo)
      void supabase.removeChannel(canal)
    }
  }, [localidadId])

  // El vencimiento por tiempo no genera eventos: se programa un temporizador al próximo "hasta".
  useEffect(() => {
    const espera = ahora === null ? 0 : msHastaProximoVencimiento(mapa, Date.now())
    if (espera === null) return
    const temporizador = setTimeout(
      () => startTransition(() => setAhora(Date.now())),
      Math.min(espera + 50, MAXIMO_TEMPORIZADOR_MS),
    )
    return () => clearTimeout(temporizador)
  }, [mapa, ahora])

  const ids = ahora === null ? Object.keys(mapa) : idsVigentes(mapa, ahora)
  const visibles = ids
    .flatMap((id) => {
      const conductor = porId.get(id)
      const hasta = mapa[id]
      return conductor && hasta ? [{ conductor, hasta }] : []
    })
    .sort((a, b) => a.conductor.nombre.localeCompare(b.conductor.nombre, 'es'))

  return (
    <section aria-labelledby="titulo-disponibles" data-conexion={conexion} className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="titulo-disponibles" className="text-lg font-semibold">
          Disponibles ahora
        </h2>
        {conexion === 'reconectando' ? (
          <p role="status" className="text-sm opacity-80">
            Reconectando…
          </p>
        ) : null}
      </div>

      {visibles.length === 0 ? (
        <EstadoVacio titulo="Nadie se marcó disponible por ahora">Probá con quien está de guardia.</EstadoVacio>
      ) : (
        <ul aria-live="polite" className="flex flex-col gap-3">
          {visibles.map(({ conductor, hasta }) => (
            <ViewTransition key={conductor.id} enter="aparecer" exit="desaparecer">
              <li className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
                <div className="flex items-center gap-3">
                  <AvatarConductor nombre={conductor.nombre} fotoPath={conductor.fotoPath} />
                  <div className="min-w-0">
                    <p className="font-semibold">
                      <Link href={`/${localidadSlug}/conductores/${conductor.slug}`} transitionTypes={HACIA_ADELANTE}>
                        {conductor.nombre}
                      </Link>
                    </p>
                    <p className="text-sm opacity-80">
                      Disponible hasta las {horaCorta(new Date(hasta), zonaHoraria)}
                      {conductor.vehiculo ? ` · ${conductor.vehiculo}` : ''}
                    </p>
                  </div>
                </div>
                <BotonesContacto
                  nombre={conductor.nombre}
                  telefono={conductor.telefono}
                  whatsapp={conductor.whatsapp}
                  mensaje={mensajeContacto({ nombreConductor: conductor.nombre, nombreApp: NOMBRE_APP })}
                />
              </li>
            </ViewTransition>
          ))}
        </ul>
      )}
    </section>
  )
}
```

Si `typecheck` marca el callback de `.on('postgres_changes', …)` (el payload de supabase-js no encaja con `EventoRealtime`), ajustar `EventoRealtime` a la forma que expone `RealtimePostgresChangesPayload` en lugar de castear.

- [ ] **Paso 5: Envoltorio de servidor e inicio**

Crear `src/app/[localidad]/disponibles.tsx`:

```tsx
import { DisponiblesAhora } from '@/componentes/disponibles-ahora'
import { listarConductores } from '@/lib/datos/conductores'
import { listarDisponibilidades } from '@/lib/datos/disponibilidades'
import { resumirConductor } from '@/lib/datos/mapeos'
import type { Localidad } from '@/lib/datos/tipos'

export async function Disponibles({ localidad }: { localidad: Localidad }) {
  const [conductores, disponibilidades] = await Promise.all([
    listarConductores(localidad.id),
    listarDisponibilidades(localidad.id),
  ])
  return (
    <DisponiblesAhora
      localidadId={localidad.id}
      localidadSlug={localidad.slug}
      zonaHoraria={localidad.config.zonaHoraria}
      conductores={conductores.map(resumirConductor)}
      iniciales={disponibilidades}
    />
  )
}
```

En `src/app/[localidad]/page.tsx`:
- agregar el import `import { Disponibles } from './disponibles'`;
- dentro de `ContenidoInicio`, después del `</section>` de la guardia, agregar:

```tsx
      <Suspense fallback={<Esqueleto className="h-40" />}>
        <Disponibles localidad={localidad} />
      </Suspense>
```

- [ ] **Paso 6: Script y E2E de tiempo real**

Crear `scripts/e2e-disponibilidad.mjs`:

```js
// SOLO para los E2E: prende o apaga la disponibilidad de un conductor ficticio en la base de DESARROLLO.
// Uso: node --env-file-if-exists=.env.db scripts/e2e-disponibilidad.mjs <prender|apagar> <slug>
import { conectarDesarrollo } from './lib/conexion.mjs'

const [accion, slug] = process.argv.slice(2)
if (!['prender', 'apagar'].includes(accion) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) {
  console.error('Uso: e2e-disponibilidad.mjs <prender|apagar> <slug>')
  process.exit(1)
}

const cliente = await conectarDesarrollo()
try {
  if (accion === 'prender') {
    const { rowCount } = await cliente.query(
      `insert into public.disponibilidades (conductor_id, localidad_id, hasta)
       select id, localidad_id, now() + interval '1 hour' from public.conductores where slug = $1
       on conflict (conductor_id) do update set hasta = excluded.hasta`,
      [slug],
    )
    if (rowCount === 0) throw new Error(`No existe el conductor ${slug}`)
  } else {
    await cliente.query(
      'delete from public.disponibilidades where conductor_id in (select id from public.conductores where slug = $1)',
      [slug],
    )
  }
} finally {
  await cliente.end()
}
```

Crear `e2e/tiempo-real.spec.ts`:

```ts
import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'

// Escribe en la base de desarrollo con el script (la publishable key no puede escribir).
function disponibilidad(accion: 'prender' | 'apagar', slug: string) {
  execFileSync('node', ['--env-file-if-exists=.env.db', 'scripts/e2e-disponibilidad.mjs', accion, slug], {
    stdio: 'inherit',
  })
}

test('quien se marca disponible aparece sin recargar, y desaparece al apagarlo', async ({ page }) => {
  disponibilidad('apagar', 'carla-diaz')
  await page.goto('/totoras')

  const disponibles = page.getByRole('region', { name: 'Disponibles ahora' })
  await expect(disponibles).toHaveAttribute('data-conexion', 'conectado', { timeout: 15_000 })
  await expect(disponibles.getByText('Carla Díaz')).toHaveCount(0)

  disponibilidad('prender', 'carla-diaz')
  await expect(disponibles.getByRole('link', { name: 'Carla Díaz' })).toBeVisible({ timeout: 15_000 })

  disponibilidad('apagar', 'carla-diaz')
  await expect(disponibles.getByText('Carla Díaz')).toHaveCount(0, { timeout: 15_000 })
})

test('los disponibles del seed figuran con su horario', async ({ page }) => {
  await page.goto('/totoras')
  const disponibles = page.getByRole('region', { name: 'Disponibles ahora' })
  await expect(disponibles.getByRole('link', { name: 'Ana Pérez' })).toBeVisible()
  await expect(disponibles.getByText(/^Disponible hasta las \d{2}:\d{2}/).first()).toBeVisible()
})
```

- [ ] **Paso 7: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
pnpm start --port 3100 &
sleep 3
curl -s http://localhost:3100/totoras | grep -o 'Disponibles ahora' | head -1
kill %1
```

Esperado: todo en verde y la sección presente en el HTML. La suscripción y el refresco se prueban en CI con `tiempo-real.spec.ts`. Opcional, para mirarlo a mano: `pnpm dev`, abrir `http://localhost:3000/totoras` y, en otra terminal, `node --env-file=.env.db scripts/e2e-disponibilidad.mjs prender carla-diaz`.

- [ ] **Paso 8: Commit y CI**

```bash
git add supabase/migrations supabase/tests/07_realtime_test.sql src scripts/e2e-disponibilidad.mjs e2e/tiempo-real.spec.ts
git commit -m "feat: mostrar los disponibles ahora con tiempo real

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: 3 checks en verde (pgTAP con 116 tests, 6 tests E2E).

---

### Tarea 8: Directorio de conductores

Lista de conductores visibles con filtro por servicio (`?servicio=<slug>`). Solo se ofrecen los servicios que tiene al menos un conductor. Cada tarjeta lleva al perfil con transición hacia adelante y la foto como elemento compartido. El link usa `prefetch={true}` para que el perfil (estático) ya esté listo al navegar: sin eso no se forma el par del elemento compartido.

**Archivos:**
- Crear: `src/lib/dominio/directorio.ts` (+ `directorio.test.ts`)
- Crear: `src/componentes/tarjeta-conductor.tsx`, `src/componentes/filtro-servicios.tsx`
- Crear: `src/app/[localidad]/conductores/page.tsx`
- Modificar: `e2e/sitio-publico.spec.ts`

**Interfaces:**
- Consume: `listarConductores`, `listarServicios`, `obtenerLocalidadOFallar` (tarea 4), `AvatarConductor` (tarea 6), `TransicionPagina`, `HACIA_ADELANTE`, `Esqueleto`, `EstadoVacio` (tarea 5), `textoVehiculo` (tarea 4).
- Produce:
  - En `@/lib/dominio/directorio`: `servicioDesdeBusqueda(valor: string | string[] | undefined, servicios: { slug: string }[]): string | null`, `filtrarPorServicio<T extends { servicios: { slug: string }[] }>(conductores: readonly T[], servicio: string | null): T[]`, `serviciosConConductores<S extends { slug: string }>(servicios: readonly S[], conductores: readonly { servicios: { slug: string }[] }[]): S[]`.
  - `<TarjetaConductor localidad conductor />` y `<FiltroServicios localidad servicios activo />`.

- [ ] **Paso 1: Tests del directorio**

Crear `src/lib/dominio/directorio.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { filtrarPorServicio, servicioDesdeBusqueda, serviciosConConductores } from './directorio'

const SERVICIOS = [
  { slug: 'aeropuerto', nombre: 'Aeropuerto' },
  { slug: 'mascotas', nombre: 'Acepta mascotas' },
  { slug: 'accesible', nombre: 'Accesible' },
]
const CONDUCTORES = [
  { nombre: 'Ana', servicios: [{ slug: 'aeropuerto' }] },
  { nombre: 'Bruno', servicios: [{ slug: 'aeropuerto' }, { slug: 'mascotas' }] },
  { nombre: 'Carla', servicios: [] },
]

describe('servicioDesdeBusqueda', () => {
  it('acepta un servicio que existe', () => {
    expect(servicioDesdeBusqueda('mascotas', SERVICIOS)).toBe('mascotas')
  })

  it('descarta valores ausentes, repetidos o desconocidos', () => {
    expect(servicioDesdeBusqueda(undefined, SERVICIOS)).toBeNull()
    expect(servicioDesdeBusqueda(['mascotas', 'aeropuerto'], SERVICIOS)).toBeNull()
    expect(servicioDesdeBusqueda('inventado', SERVICIOS)).toBeNull()
  })
})

describe('filtrarPorServicio', () => {
  it('sin servicio devuelve todos', () => {
    expect(filtrarPorServicio(CONDUCTORES, null)).toHaveLength(3)
  })

  it('deja solo a quienes ofrecen el servicio', () => {
    expect(filtrarPorServicio(CONDUCTORES, 'mascotas').map((c) => c.nombre)).toEqual(['Bruno'])
  })
})

describe('serviciosConConductores', () => {
  it('ofrece solo los servicios que tiene al menos un conductor, en el mismo orden', () => {
    expect(serviciosConConductores(SERVICIOS, CONDUCTORES).map((s) => s.slug)).toEqual(['aeropuerto', 'mascotas'])
  })
})
```

Correr: `pnpm test src/lib/dominio/directorio.test.ts`
Esperado: FAIL, no existe `./directorio`.

- [ ] **Paso 2: Implementar el directorio**

Crear `src/lib/dominio/directorio.ts`:

```ts
/** Valida el `?servicio=` de la URL contra el catálogo. Cualquier otro valor equivale a "todos". */
export function servicioDesdeBusqueda(
  valor: string | string[] | undefined,
  servicios: readonly { slug: string }[],
): string | null {
  if (typeof valor !== 'string') return null
  return servicios.some((servicio) => servicio.slug === valor) ? valor : null
}

export function filtrarPorServicio<T extends { servicios: readonly { slug: string }[] }>(
  conductores: readonly T[],
  servicio: string | null,
): T[] {
  if (!servicio) return [...conductores]
  return conductores.filter((conductor) => conductor.servicios.some((s) => s.slug === servicio))
}

export function serviciosConConductores<S extends { slug: string }>(
  servicios: readonly S[],
  conductores: readonly { servicios: readonly { slug: string }[] }[],
): S[] {
  const ofrecidos = new Set(conductores.flatMap((conductor) => conductor.servicios.map((s) => s.slug)))
  return servicios.filter((servicio) => ofrecidos.has(servicio.slug))
}
```

Correr: `pnpm test src/lib/dominio/directorio.test.ts`
Esperado: PASS, 5 tests.

- [ ] **Paso 3: Tarjeta y filtro**

Crear `src/componentes/tarjeta-conductor.tsx`:

```tsx
import Link from 'next/link'
import { AvatarConductor } from '@/componentes/avatar-conductor'
import { HACIA_ADELANTE } from '@/componentes/transicion-pagina'
import type { ConductorPublico } from '@/lib/datos/tipos'
import { textoVehiculo } from '@/lib/dominio/formato'

/** Tarjeta del directorio. La foto es elemento compartido con el perfil (idTransicion). */
export function TarjetaConductor({ localidad, conductor }: { localidad: string; conductor: ConductorPublico }) {
  const vehiculo = textoVehiculo(conductor.vehiculo)
  return (
    <Link
      href={`/${localidad}/conductores/${conductor.slug}`}
      prefetch={true}
      transitionTypes={HACIA_ADELANTE}
      className="flex items-center gap-3 rounded-2xl border border-black/10 p-4"
    >
      <AvatarConductor nombre={conductor.nombre} fotoPath={conductor.fotoPath} idTransicion={conductor.id} />
      <div className="min-w-0">
        <p className="font-semibold">{conductor.nombre}</p>
        {vehiculo ? <p className="text-sm opacity-80">{vehiculo}</p> : null}
        {conductor.servicios.length > 0 ? (
          <p className="mt-1 text-sm opacity-80">{conductor.servicios.map((s) => s.nombre).join(' · ')}</p>
        ) : null}
      </div>
    </Link>
  )
}
```

Crear `src/componentes/filtro-servicios.tsx`:

```tsx
import Link from 'next/link'
import type { Servicio } from '@/lib/datos/tipos'

const CLASE_OPCION =
  'inline-flex h-9 items-center rounded-full border border-black/15 px-3 text-sm aria-[current=page]:border-acento aria-[current=page]:bg-acento aria-[current=page]:text-white'

export function FiltroServicios({
  localidad,
  servicios,
  activo,
}: {
  localidad: string
  servicios: Servicio[]
  activo: string | null
}) {
  const base = `/${localidad}/conductores`
  return (
    <nav aria-label="Filtrar por servicio">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href={base} scroll={false} aria-current={activo === null ? 'page' : undefined} className={CLASE_OPCION}>
            Todos
          </Link>
        </li>
        {servicios.map((servicio) => (
          <li key={servicio.slug}>
            <Link
              href={`${base}?servicio=${servicio.slug}`}
              scroll={false}
              aria-current={activo === servicio.slug ? 'page' : undefined}
              className={CLASE_OPCION}
            >
              {servicio.nombre}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
```

- [ ] **Paso 4: Página del directorio**

Crear `src/app/[localidad]/conductores/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { FiltroServicios } from '@/componentes/filtro-servicios'
import { TarjetaConductor } from '@/componentes/tarjeta-conductor'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { listarConductores } from '@/lib/datos/conductores'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { listarServicios } from '@/lib/datos/servicios'
import { filtrarPorServicio, servicioDesdeBusqueda, serviciosConConductores } from '@/lib/dominio/directorio'

export const metadata: Metadata = { title: 'Conductores' }

type Props = PageProps<'/[localidad]/conductores'>

export default function PaginaConductores({ params, searchParams }: Props) {
  return (
    <TransicionPagina>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Conductores</h1>
        <Suspense fallback={<Esqueleto className="h-72" />}>
          <Directorio params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  )
}

async function Directorio({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ localidad: slug }, busqueda] = await Promise.all([params, searchParams])
  const localidad = await obtenerLocalidadOFallar(slug)
  const [conductores, servicios] = await Promise.all([listarConductores(localidad.id), listarServicios()])
  const ofrecidos = serviciosConConductores(servicios, conductores)
  const servicio = servicioDesdeBusqueda(busqueda.servicio, ofrecidos)
  const lista = filtrarPorServicio(conductores, servicio)

  return (
    <>
      {ofrecidos.length > 0 ? <FiltroServicios localidad={localidad.slug} servicios={ofrecidos} activo={servicio} /> : null}
      {lista.length === 0 ? (
        <EstadoVacio titulo="Todavía no hay conductores en el directorio" />
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((conductor) => (
            <li key={conductor.id}>
              <TarjetaConductor localidad={localidad.slug} conductor={conductor} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
```

- [ ] **Paso 5: E2E del directorio**

Agregar al final de `e2e/sitio-publico.spec.ts`:

```ts
test('el directorio lista a los conductores visibles y filtra por servicio', async ({ page }) => {
  await page.goto('/totoras/conductores')
  await expect(page.getByRole('heading', { level: 1, name: 'Conductores' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ana Pérez/ })).toBeVisible()
  // Iván Molina está oculto (sin consentimiento): no figura.
  await expect(page.getByText('Iván Molina')).toHaveCount(0)

  const filtro = page.getByRole('navigation', { name: 'Filtrar por servicio' })
  await filtro.getByRole('link', { name: 'Aeropuerto' }).click()
  await expect(page).toHaveURL(/\?servicio=aeropuerto$/)
  await expect(filtro.getByRole('link', { name: 'Aeropuerto' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('link', { name: /Diego Ruiz/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ana Pérez/ })).toHaveCount(0)
})
```

- [ ] **Paso 6: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
pnpm start --port 3100 &
sleep 3
curl -s 'http://localhost:3100/totoras/conductores' | grep -oE 'href="/totoras/conductores/[a-z0-9-]+"' | sort -u | wc -l
curl -s 'http://localhost:3100/totoras/conductores?servicio=aeropuerto' | grep -o 'Diego Ruiz' | head -1
kill %1
```

Esperado: todo en verde; el primer `curl` cuenta 8 links a perfiles (los 8 visibles del seed) y el segundo encuentra a Diego Ruiz.

- [ ] **Paso 7: Commit y CI**

```bash
git add src e2e/sitio-publico.spec.ts
git commit -m "feat: agregar el directorio de conductores con filtro por servicio

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: 3 checks en verde (7 tests E2E).

---

### Tarea 9: Perfil del conductor

Foto, vehículo, servicios, contacto, tarifas (propias o de referencia, con su antigüedad) y próximas guardias. La página es **estática**: todo sale de lecturas cacheadas y de `horaDeReferencia()`. Por eso el `prefetch={true}` del directorio es barato y la foto puede viajar como elemento compartido. Las próximas guardias se calculan con la hora de referencia y el cliente descarta, al montar, las que ya terminaron.

**Archivos:**
- Modificar: `src/lib/dominio/guardias.ts` y `guardias.test.ts`
- Crear: `src/componentes/proximas-guardias.tsx`, `src/componentes/lista-tarifas.tsx`
- Crear: `src/app/[localidad]/conductores/[slug]/page.tsx`
- Modificar: `e2e/sitio-publico.spec.ts`

**Interfaces:**
- Consume: `obtenerLocalidad`, `obtenerLocalidadOFallar`, `listarConductores`, `obtenerConductor`, `obtenerTarifas`, `obtenerTurnos`, `horaDeReferencia` (tarea 4), `resolverTarifas`, `antiguedadTarifa`, `type TarifaParaDestino` (`@/lib/dominio/tarifas`), `rangoTurno` (`@/lib/dominio/turnos`), `partesLocales`, `aFechaIso`, `sumarDias` (`@/lib/dominio/zona-horaria`), `AvatarConductor`, `BotonesContacto` (tarea 6), `HACIA_ATRAS`, `TransicionPagina` (tarea 5).
- Produce:
  - `type GuardiaProxima = { fecha: string; franja: Franja; inicio: string; fin: string }` y `proximasGuardias(turnos, conductorId, ahora: Date, config: ConfigTurnos, limite: number): GuardiaProxima[]` en `@/lib/dominio/guardias`.
  - `<ListaTarifas destinos filas referencia marcarReferencia />` (la reusa la tarea 12).
  - `<ProximasGuardias guardias zonaHoraria />` (cliente).

- [ ] **Paso 1: Test de las próximas guardias**

En `src/lib/dominio/guardias.test.ts`, reemplazar el import por:

```ts
import { buscarTurno, etiquetaFranja, proximasGuardias } from './guardias'
```

y agregar al final:

```ts
describe('proximasGuardias', () => {
  const CONFIG = { zonaHoraria: 'America/Argentina/Buenos_Aires', inicioTurnoDia: '06:00', inicioTurnoNoche: '22:00' }
  const TURNOS = [
    { fecha: '2026-12-02', franja: 'noche' as const, conductorId: 'a' },
    { fecha: '2026-11-30', franja: 'noche' as const, conductorId: 'a' }, // terminó el 1/12 a las 06:00
    { fecha: '2026-12-01', franja: 'dia' as const, conductorId: 'a' }, // en curso
    { fecha: '2026-12-01', franja: 'noche' as const, conductorId: 'b' },
  ]
  const MEDIODIA_DEL_1 = new Date('2026-12-01T15:00:00Z') // 12:00 en Argentina

  it('devuelve los turnos del conductor que todavía no terminaron, ordenados, con inicio y fin', () => {
    expect(proximasGuardias(TURNOS, 'a', MEDIODIA_DEL_1, CONFIG, 5)).toEqual([
      { fecha: '2026-12-01', franja: 'dia', inicio: '2026-12-01T09:00:00.000Z', fin: '2026-12-02T01:00:00.000Z' },
      { fecha: '2026-12-02', franja: 'noche', inicio: '2026-12-03T01:00:00.000Z', fin: '2026-12-03T09:00:00.000Z' },
    ])
  })

  it('respeta el límite', () => {
    expect(proximasGuardias(TURNOS, 'a', MEDIODIA_DEL_1, CONFIG, 1)).toHaveLength(1)
  })

  it('no devuelve nada para quien no tiene turnos', () => {
    expect(proximasGuardias(TURNOS, 'z', MEDIODIA_DEL_1, CONFIG, 5)).toEqual([])
  })
})
```

Correr: `pnpm test src/lib/dominio/guardias.test.ts`
Esperado: FAIL, `proximasGuardias` no existe.

- [ ] **Paso 2: Implementar las próximas guardias**

En `src/lib/dominio/guardias.ts`, reemplazar el import por:

```ts
import { rangoTurno, type ConfigTurnos, type Franja, type Turno } from './turnos'
```

y agregar al final:

```ts
export type GuardiaProxima = { fecha: string; franja: Franja; inicio: string; fin: string }

/** Turnos de un conductor cuyo fin es posterior a `ahora` (spec 8.1: "próxima guardia"), ordenados por inicio. */
export function proximasGuardias(
  turnos: readonly (Turno & { conductorId: string })[],
  conductorId: string,
  ahora: Date,
  config: ConfigTurnos,
  limite: number,
): GuardiaProxima[] {
  return turnos
    .filter((turno) => turno.conductorId === conductorId)
    .map((turno) => {
      const { inicio, fin } = rangoTurno(turno, config)
      return { fecha: turno.fecha, franja: turno.franja, inicio: inicio.toISOString(), fin: fin.toISOString() }
    })
    .filter((guardia) => Date.parse(guardia.fin) > ahora.getTime())
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .slice(0, limite)
}
```

Correr: `pnpm test src/lib/dominio/guardias.test.ts`
Esperado: PASS, 6 tests.

- [ ] **Paso 3: Componentes de tarifas y guardias**

Crear `src/componentes/lista-tarifas.tsx`:

```tsx
import type { Destino } from '@/lib/datos/tipos'
import { formatearPrecio, textoAntiguedad } from '@/lib/dominio/formato'
import { antiguedadTarifa, type TarifaParaDestino } from '@/lib/dominio/tarifas'

/**
 * Precio por destino con su antigüedad (spec 8.3). `referencia` es la hora de referencia cacheada (ISO):
 * alcanza para contar días sin volver dinámica la página.
 */
export function ListaTarifas({
  destinos,
  filas,
  referencia,
  marcarReferencia,
}: {
  destinos: Destino[]
  filas: TarifaParaDestino[]
  referencia: string
  /** En el perfil se aclara cuál es la tarifa base; en la página de tarifas todas lo son. */
  marcarReferencia: boolean
}) {
  const nombres = new Map(destinos.map((destino) => [destino.id, destino.nombre]))
  const ahora = new Date(referencia)
  return (
    <dl className="flex flex-col divide-y divide-black/10 rounded-2xl border border-black/10">
      {filas.map(({ destinoId, tarifa, esReferencia }) => {
        const antiguedad = tarifa ? antiguedadTarifa(tarifa.actualizadoAt, ahora) : null
        return (
          <div key={destinoId} className="flex items-start justify-between gap-3 px-4 py-3">
            <dt className="font-medium">{nombres.get(destinoId)}</dt>
            <dd className="text-right">
              {tarifa && antiguedad ? (
                <>
                  <span className="font-semibold">{formatearPrecio(tarifa.precio)}</span>
                  <span className="block text-xs opacity-80">
                    {marcarReferencia && esReferencia ? 'Tarifa de referencia · ' : ''}
                    {textoAntiguedad(antiguedad.dias)}
                  </span>
                  {antiguedad.desactualizada ? (
                    <span className="block text-xs font-medium">Puede estar desactualizada</span>
                  ) : null}
                </>
              ) : (
                <span className="text-sm opacity-80">Consultar</span>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
```

Crear `src/componentes/proximas-guardias.tsx`:

```tsx
'use client'

import { useEffect, useState } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { capitalizar, fechaLarga, horaCorta } from '@/lib/dominio/formato'
import { etiquetaFranja, type GuardiaProxima } from '@/lib/dominio/guardias'

const MAXIMO = 5

/**
 * La lista viene de un caché que se renueva cada hora: al montar se descartan las guardias que ya terminaron.
 * La hora se lee en un temporizador (no durante el render ni con setState sincrónico en el efecto).
 */
export function ProximasGuardias({ guardias, zonaHoraria }: { guardias: GuardiaProxima[]; zonaHoraria: string }) {
  const [ahora, setAhora] = useState<number | null>(null)
  useEffect(() => {
    const temporizador = setTimeout(() => setAhora(Date.now()), 0)
    return () => clearTimeout(temporizador)
  }, [])

  const vigentes = (ahora === null ? guardias : guardias.filter((g) => Date.parse(g.fin) > ahora)).slice(0, MAXIMO)
  if (vigentes.length === 0) return <EstadoVacio titulo="No tiene guardias cargadas en los próximos días" />

  return (
    <ul className="flex flex-col gap-2">
      {vigentes.map((guardia) => (
        <li key={`${guardia.fecha}-${guardia.franja}`} className="rounded-xl border border-black/10 px-4 py-3">
          <p className="font-medium">{capitalizar(fechaLarga(new Date(guardia.inicio), zonaHoraria))}</p>
          <p className="text-sm opacity-80">
            Turno {etiquetaFranja(guardia.franja).toLowerCase()}, de {horaCorta(new Date(guardia.inicio), zonaHoraria)} a{' '}
            {horaCorta(new Date(guardia.fin), zonaHoraria)}
          </p>
        </li>
      ))}
    </ul>
  )
}
```

- [ ] **Paso 4: Página del perfil**

Crear `src/app/[localidad]/conductores/[slug]/page.tsx`:

```tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { AvatarConductor } from '@/componentes/avatar-conductor'
import { BotonesContacto } from '@/componentes/botones-contacto'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { ListaTarifas } from '@/componentes/lista-tarifas'
import { ProximasGuardias } from '@/componentes/proximas-guardias'
import { HACIA_ATRAS, TransicionPagina } from '@/componentes/transicion-pagina'
import { NOMBRE_APP } from '@/lib/config/app'
import { listarConductores, obtenerConductor } from '@/lib/datos/conductores'
import { obtenerTurnos } from '@/lib/datos/guardias'
import { obtenerLocalidad, obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { obtenerTarifas } from '@/lib/datos/tarifas'
import { mensajeContacto } from '@/lib/dominio/contacto'
import { textoVehiculo } from '@/lib/dominio/formato'
import { proximasGuardias } from '@/lib/dominio/guardias'
import { esSlugValido } from '@/lib/dominio/slug'
import { resolverTarifas } from '@/lib/dominio/tarifas'
import { aFechaIso, partesLocales, sumarDias } from '@/lib/dominio/zona-horaria'
import { horaDeReferencia } from '@/lib/tiempo'

// Título fijo: generateMetadata con params volvería dinámica una página que hoy es estática.
export const metadata: Metadata = { title: 'Conductor' }

/** "_" no es un slug válido: si no hay conductores, el único parámetro prerenderizado responde 404. */
const SIN_CONDUCTORES = '_'

export async function generateStaticParams({ params }: { params: { localidad: string } }) {
  const localidad = await obtenerLocalidad(params.localidad)
  const conductores = localidad ? await listarConductores(localidad.id) : []
  // Con Cache Components no se puede devolver una lista vacía (error de build).
  return conductores.length > 0 ? conductores.map((conductor) => ({ slug: conductor.slug })) : [{ slug: SIN_CONDUCTORES }]
}

type Props = PageProps<'/[localidad]/conductores/[slug]'>

export default function PaginaConductor({ params }: Props) {
  return (
    <TransicionPagina>
      <Suspense fallback={<Esqueleto className="mt-4 h-96" />}>
        <Perfil params={params} />
      </Suspense>
    </TransicionPagina>
  )
}

async function Perfil({ params }: Pick<Props, 'params'>) {
  const { localidad: slugLocalidad, slug } = await params
  const localidad = await obtenerLocalidadOFallar(slugLocalidad)
  const conductor = esSlugValido(slug) ? await obtenerConductor(localidad.id, slug) : null
  if (!conductor) notFound()

  const referencia = await horaDeReferencia()
  const { zonaHoraria } = localidad.config
  // Desde ayer (una noche de ayer puede seguir en curso) y 62 días como máximo (límite de turnos_publicos).
  const desde = sumarDias(aFechaIso(partesLocales(new Date(referencia), zonaHoraria)), -1)
  const [{ destinos, tarifas }, turnos] = await Promise.all([
    obtenerTarifas(localidad.id),
    obtenerTurnos({ id: localidad.id, slug: localidad.slug }, desde, sumarDias(desde, 62)),
  ])

  const filasTarifas = resolverTarifas(
    destinos.map((destino) => destino.id),
    tarifas.filter((tarifa) => tarifa.conductorId === conductor.id),
    tarifas.filter((tarifa) => tarifa.conductorId === null),
  )
  const guardias = proximasGuardias(turnos, conductor.id, new Date(referencia), localidad.config, 8)
  const vehiculo = textoVehiculo(conductor.vehiculo)

  return (
    <article className="flex flex-col gap-6 py-4">
      <Link href={`/${localidad.slug}/conductores`} transitionTypes={HACIA_ATRAS} className="text-sm underline">
        <span aria-hidden="true">← </span>Volver a conductores
      </Link>

      <header className="flex items-center gap-4">
        <AvatarConductor nombre={conductor.nombre} fotoPath={conductor.fotoPath} tamano="grande" idTransicion={conductor.id} />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{conductor.nombre}</h1>
          {vehiculo ? <p className="opacity-80">{vehiculo}</p> : null}
        </div>
      </header>

      <BotonesContacto
        nombre={conductor.nombre}
        telefono={conductor.telefono}
        whatsapp={conductor.whatsapp}
        mensaje={mensajeContacto({ nombreConductor: conductor.nombre, nombreApp: NOMBRE_APP })}
      />

      {conductor.bio ? <p>{conductor.bio}</p> : null}

      {conductor.servicios.length > 0 ? (
        <section aria-labelledby="titulo-servicios" className="flex flex-col gap-2">
          <h2 id="titulo-servicios" className="text-lg font-semibold">
            Servicios
          </h2>
          <ul className="flex flex-wrap gap-2">
            {conductor.servicios.map((servicio) => (
              <li key={servicio.slug} className="rounded-full bg-black/5 px-3 py-1 text-sm">
                {servicio.nombre}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="titulo-tarifas" className="flex flex-col gap-2">
        <h2 id="titulo-tarifas" className="text-lg font-semibold">
          Tarifas
        </h2>
        {destinos.length === 0 ? (
          <EstadoVacio titulo="Todavía no hay tarifas cargadas" />
        ) : (
          <ListaTarifas destinos={destinos} filas={filasTarifas} referencia={referencia} marcarReferencia />
        )}
      </section>

      <section aria-labelledby="titulo-guardias" className="flex flex-col gap-2">
        <h2 id="titulo-guardias" className="text-lg font-semibold">
          Próximas guardias
        </h2>
        <ProximasGuardias guardias={guardias} zonaHoraria={zonaHoraria} />
      </section>
    </article>
  )
}
```

- [ ] **Paso 5: E2E del perfil**

En `e2e/sitio-publico.spec.ts`, agregar debajo del import de Playwright:

```ts
import { NOMBRE_APP } from '../src/lib/config/app'
```

y al final del archivo:

```ts
test('del inicio al perfil, con los links de contacto correctos', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Conductores' }).click()
  await expect(page).toHaveURL(/\/totoras\/conductores$/)

  await page.getByRole('link', { name: /Ana Pérez/ }).click()
  await expect(page).toHaveURL(/\/totoras\/conductores\/ana-perez$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeVisible()

  const mensaje = encodeURIComponent(`Hola Ana, te escribo desde ${NOMBRE_APP}. Necesito un remis.`)
  await expect(page.getByRole('link', { name: 'WhatsApp a Ana Pérez' })).toHaveAttribute(
    'href',
    `https://wa.me/5493476000101?text=${mensaje}`,
  )
  await expect(page.getByRole('link', { name: 'Llamar a Ana Pérez' })).toHaveAttribute('href', 'tel:+5493476000101')
})

test('el perfil marca la tarifa de referencia y la desactualizada, y lista las próximas guardias', async ({ page }) => {
  await page.goto('/totoras/conductores/bruno-gomez')
  const tarifas = page.getByRole('region', { name: 'Tarifas' })
  // Bruno cargó su tarifa a Rosario hace 90 días; el resto de los destinos usa la tarifa base.
  await expect(tarifas.getByText(/42\.000/)).toBeVisible()
  await expect(tarifas.getByText('Puede estar desactualizada')).toBeVisible()
  await expect(tarifas.getByText(/^Tarifa de referencia/).first()).toBeVisible()

  const guardias = page.getByRole('region', { name: 'Próximas guardias' })
  await expect(guardias.getByRole('listitem').first()).toContainText(/Turno (día|noche), de \d{2}:\d{2} a \d{2}:\d{2}/)
})

test('un conductor oculto o inexistente responde "no encontrado"', async ({ page }) => {
  for (const slug of ['ivan-molina', 'no-existe']) {
    await page.goto(`/totoras/conductores/${slug}`)
    await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible()
  }
})
```

- [ ] **Paso 6: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
pnpm start --port 3100 &
sleep 3
curl -s http://localhost:3100/totoras/conductores/ana-perez | grep -o 'https://wa.me/5493476000101?text=Hola%20Ana' | head -1
curl -s http://localhost:3100/totoras/conductores/bruno-gomez | grep -o 'Puede estar desactualizada' | head -1
kill %1
```

Esperado: todo en verde; en la salida del build, los perfiles del seed (`/totoras/conductores/ana-perez`, …) aparecen prerenderizados; los dos `curl` encuentran su texto.

- [ ] **Paso 7: Commit y CI**

```bash
git add src e2e/sitio-publico.spec.ts
git commit -m "feat: agregar el perfil del conductor con tarifas y próximas guardias

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: 3 checks en verde (10 tests E2E).

---

### Tarea 10: Calendario de guardias

Agenda del mes (`?mes=YYYY-MM`; por defecto, el mes del turno vigente: el día 1 antes de las 06:00 todavía es la noche del último día del mes anterior): un renglón por día con el turno día y el turno noche, nombre y botón de llamar. El turno vigente queda resaltado (`aria-current`). En el celular, una agenda vertical se lee mejor que una grilla de 7 columnas con dos nombres por celda.

**Archivos:**
- Crear: `src/lib/dominio/calendario.ts` (+ `calendario.test.ts`)
- Crear: `src/app/[localidad]/guardias/page.tsx`
- Modificar: `e2e/sitio-publico.spec.ts`

**Interfaces:**
- Consume: `obtenerTurnos`, `ahoraEnServidor`, `obtenerLocalidadOFallar` (tarea 4), `turnoActual` (`@/lib/dominio/turnos`), `aFechaIso`, `sumarDias` (`@/lib/dominio/zona-horaria`), `etiquetaFranja` (tarea 6), `capitalizar` (tarea 4), `linkLlamada` (`@/lib/dominio/contacto`).
- Produce, en `@/lib/dominio/calendario`: `esMesValido(valor: unknown): valor is string`, `mesDeFecha(fechaIso): string`, `sumarMeses(mes, delta): string`, `rangoDelMes(mes): { desde: string; hasta: string }`, `nombreDelMes(mes): string`, `type DiaAgenda<T> = { fecha: string; dia: number; turnos: { dia: T | null; noche: T | null } }`, `diasDelMes<T extends Turno>(mes, turnos): DiaAgenda<T>[]`.

- [ ] **Paso 1: Tests del calendario**

Crear `src/lib/dominio/calendario.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { diasDelMes, esMesValido, mesDeFecha, nombreDelMes, rangoDelMes, sumarMeses } from './calendario'

describe('esMesValido', () => {
  it.each(['2026-01', '2026-12'])('acepta %s', (mes) => {
    expect(esMesValido(mes)).toBe(true)
  })

  it('rechaza lo que no es un mes YYYY-MM', () => {
    // Un bucle y no it.each: it.each expande los arreglos como argumentos.
    for (const valor of [undefined, '', '2026-13', '2026-00', '2026-1', '26-01', ['2026-01']]) {
      expect(esMesValido(valor)).toBe(false)
    }
  })
})

describe('mesDeFecha y sumarMeses', () => {
  it('toma el mes de una fecha', () => {
    expect(mesDeFecha('2026-12-31')).toBe('2026-12')
  })

  it('suma y resta meses cruzando el año', () => {
    expect(sumarMeses('2026-12', 1)).toBe('2027-01')
    expect(sumarMeses('2026-01', -1)).toBe('2025-12')
    expect(sumarMeses('2026-05', 0)).toBe('2026-05')
  })
})

describe('rangoDelMes', () => {
  it('va del primero al último día', () => {
    expect(rangoDelMes('2026-11')).toEqual({ desde: '2026-11-01', hasta: '2026-11-30' })
    expect(rangoDelMes('2026-02')).toEqual({ desde: '2026-02-01', hasta: '2026-02-28' })
    expect(rangoDelMes('2028-02')).toEqual({ desde: '2028-02-01', hasta: '2028-02-29' })
  })
})

describe('nombreDelMes', () => {
  it('nombra el mes en español con el año', () => {
    expect(nombreDelMes('2026-12')).toMatch(/^diciembre.*2026$/)
  })
})

describe('diasDelMes', () => {
  it('arma un día por fecha y ubica cada turno en su franja', () => {
    const turnos = [
      { fecha: '2026-02-01', franja: 'noche' as const, nombre: 'Bruno' },
      { fecha: '2026-02-01', franja: 'dia' as const, nombre: 'Ana' },
      { fecha: '2026-02-28', franja: 'dia' as const, nombre: 'Carla' },
      { fecha: '2026-03-01', franja: 'dia' as const, nombre: 'Fuera del mes' },
    ]
    const dias = diasDelMes('2026-02', turnos)
    expect(dias).toHaveLength(28)
    expect(dias[0]).toEqual({
      fecha: '2026-02-01',
      dia: 1,
      turnos: { dia: turnos[1], noche: turnos[0] },
    })
    expect(dias[1]?.turnos).toEqual({ dia: null, noche: null })
    expect(dias[27]?.turnos.dia?.nombre).toBe('Carla')
  })
})
```

Correr: `pnpm test src/lib/dominio/calendario.test.ts`
Esperado: FAIL, no existe `./calendario`.

- [ ] **Paso 2: Implementar el calendario**

Crear `src/lib/dominio/calendario.ts`:

```ts
import type { Turno } from './turnos'
import { aFechaIso, sumarDias } from './zona-horaria'

const FORMATO_MES = /^(\d{4})-(0[1-9]|1[0-2])$/

/** Mes con formato YYYY-MM (el `?mes=` de la URL). */
export function esMesValido(valor: unknown): valor is string {
  return typeof valor === 'string' && FORMATO_MES.test(valor)
}

function partesMes(mes: string): { anio: number; mes: number } {
  const coincidencia = FORMATO_MES.exec(mes)
  if (!coincidencia) throw new Error(`Mes inválido: ${mes}`)
  return { anio: Number(coincidencia[1]), mes: Number(coincidencia[2]) }
}

export function mesDeFecha(fechaIso: string): string {
  return fechaIso.slice(0, 7)
}

export function sumarMeses(mes: string, delta: number): string {
  const partes = partesMes(mes)
  const fecha = new Date(Date.UTC(partes.anio, partes.mes - 1 + delta, 1))
  return aFechaIso({ anio: fecha.getUTCFullYear(), mes: fecha.getUTCMonth() + 1, dia: 1 }).slice(0, 7)
}

export function rangoDelMes(mes: string): { desde: string; hasta: string } {
  const desde = `${mes}-01`
  return { desde, hasta: sumarDias(`${sumarMeses(mes, 1)}-01`, -1) }
}

/** "diciembre de 2026" */
export function nombreDelMes(mes: string): string {
  const partes = partesMes(mes)
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(partes.anio, partes.mes - 1, 1)),
  )
}

export type DiaAgenda<T> = { fecha: string; dia: number; turnos: { dia: T | null; noche: T | null } }

/** Un elemento por día del mes, con el turno de cada franja (o null si no está cargado). */
export function diasDelMes<T extends Turno>(mes: string, turnos: readonly T[]): DiaAgenda<T>[] {
  const { desde, hasta } = rangoDelMes(mes)
  const porClave = new Map(turnos.map((turno) => [`${turno.fecha}|${turno.franja}`, turno]))
  const dias: DiaAgenda<T>[] = []
  for (let fecha = desde, dia = 1; fecha <= hasta; fecha = sumarDias(fecha, 1), dia++) {
    dias.push({
      fecha,
      dia,
      turnos: { dia: porClave.get(`${fecha}|dia`) ?? null, noche: porClave.get(`${fecha}|noche`) ?? null },
    })
  }
  return dias
}
```

Correr: `pnpm test src/lib/dominio/calendario.test.ts`
Esperado: PASS, 8 tests.

- [ ] **Paso 3: Página de guardias**

Crear `src/app/[localidad]/guardias/page.tsx`:

```tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerTurnos } from '@/lib/datos/guardias'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import type { TurnoPublico } from '@/lib/datos/tipos'
import { diasDelMes, esMesValido, mesDeFecha, nombreDelMes, rangoDelMes, sumarMeses } from '@/lib/dominio/calendario'
import { linkLlamada } from '@/lib/dominio/contacto'
import { capitalizar } from '@/lib/dominio/formato'
import { etiquetaFranja } from '@/lib/dominio/guardias'
import { turnoActual, type Franja, type Turno } from '@/lib/dominio/turnos'
import { ahoraEnServidor } from '@/lib/tiempo'

export const metadata: Metadata = { title: 'Guardias' }

type Props = PageProps<'/[localidad]/guardias'>

export default function PaginaGuardias({ params, searchParams }: Props) {
  return (
    <TransicionPagina>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Guardias</h1>
        <Suspense fallback={<Esqueleto className="h-[32rem]" />}>
          <Agenda params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  )
}

const DIA_SEMANA = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' })

async function Agenda({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ localidad: slug }, busqueda] = await Promise.all([params, searchParams])
  const localidad = await obtenerLocalidadOFallar(slug)

  const ahora = await ahoraEnServidor()
  const vigente = turnoActual(ahora, localidad.config)
  const mes = esMesValido(busqueda.mes) ? busqueda.mes : mesDeFecha(vigente.fecha)

  const { desde, hasta } = rangoDelMes(mes)
  const turnos = await obtenerTurnos({ id: localidad.id, slug: localidad.slug }, desde, hasta)
  const dias = diasDelMes(mes, turnos)
  const base = `/${localidad.slug}/guardias`

  return (
    <section aria-labelledby="titulo-mes" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Link href={`${base}?mes=${sumarMeses(mes, -1)}`} scroll={false} className="px-2 py-2 text-sm underline">
          <span aria-hidden="true">← </span>
          <span className="sr-only">Mes anterior: </span>
          {capitalizar(nombreDelMes(sumarMeses(mes, -1)))}
        </Link>
        <h2 id="titulo-mes" className="text-lg font-semibold">
          {capitalizar(nombreDelMes(mes))}
        </h2>
        <Link href={`${base}?mes=${sumarMeses(mes, 1)}`} scroll={false} className="px-2 py-2 text-sm underline">
          <span className="sr-only">Mes siguiente: </span>
          {capitalizar(nombreDelMes(sumarMeses(mes, 1)))}
          <span aria-hidden="true"> →</span>
        </Link>
      </div>

      {turnos.length === 0 ? (
        <EstadoVacio titulo="Todavía no se cargaron las guardias de este mes" />
      ) : (
        <ol className="flex flex-col divide-y divide-black/10 rounded-2xl border border-black/10">
          {dias.map(({ fecha, dia, turnos: delDia }) => (
            <li key={fecha} className="flex gap-3 px-3 py-2">
              <p className="w-12 shrink-0 text-sm">
                <span className="block capitalize opacity-80">{DIA_SEMANA.format(new Date(`${fecha}T12:00:00Z`))}</span>
                <span className="text-lg font-semibold">{dia}</span>
              </p>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <RenglonFranja turno={delDia.dia} franja="dia" fecha={fecha} vigente={vigente} />
                <RenglonFranja turno={delDia.noche} franja="noche" fecha={fecha} vigente={vigente} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function RenglonFranja({
  turno,
  franja,
  fecha,
  vigente,
}: {
  turno: TurnoPublico | null
  franja: Franja
  fecha: string
  vigente: Turno
}) {
  const esVigente = vigente.fecha === fecha && vigente.franja === franja
  return (
    <p
      aria-current={esVigente ? 'true' : undefined}
      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm aria-[current=true]:bg-acento/10 aria-[current=true]:font-semibold"
    >
      <span className="min-w-0">
        <span className="opacity-80">{etiquetaFranja(franja)}: </span>
        {turno ? turno.nombre : 'Sin cargar'}
        {esVigente ? <span className="ml-2 rounded bg-acento px-1.5 text-white">Ahora</span> : null}
      </span>
      {turno ? (
        <a href={linkLlamada(turno.telefono)} className="shrink-0 rounded-md border border-acento bg-fondo px-2 py-1 text-acento">
          Llamar<span className="sr-only"> a {turno.nombre}</span>
        </a>
      ) : null}
    </p>
  )
}
```

`ahoraEnServidor()` va después de `await searchParams`: la página ya es dinámica por el `?mes=`, así que leer la hora no agrega costo.

- [ ] **Paso 4: E2E del calendario**

Agregar al final de `e2e/sitio-publico.spec.ts`:

```ts
test('el calendario de guardias resalta el turno actual y navega entre meses', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Guardias' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Guardias' })).toBeVisible()

  const ahora = page.locator('[aria-current="true"]')
  await expect(ahora).toHaveCount(1)
  await expect(ahora).toContainText('Ahora')
  await expect(ahora.getByRole('link', { name: /^Llamar a / })).toHaveAttribute('href', /^tel:\+549/)

  const mes = page.getByRole('heading', { level: 2 })
  const mesActual = await mes.textContent()
  await page.getByRole('link', { name: /^Mes siguiente/ }).click()
  await expect(page).toHaveURL(/\?mes=\d{4}-\d{2}$/)
  await expect(mes).not.toHaveText(mesActual ?? '')
})
```

- [ ] **Paso 5: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
pnpm start --port 3100 &
sleep 3
curl -s http://localhost:3100/totoras/guardias | grep -o 'aria-current="true"' | wc -l
curl -s 'http://localhost:3100/totoras/guardias?mes=2020-01' | grep -o 'Todavía no se cargaron las guardias de este mes' | head -1
kill %1
```

Esperado: todo en verde; el primer `curl` imprime `1` (un solo turno marcado como vigente) y el segundo encuentra el estado vacío.

- [ ] **Paso 6: Commit y CI**

```bash
git add src e2e/sitio-publico.spec.ts
git commit -m "feat: agregar el calendario de guardias del mes con el turno actual resaltado

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: 3 checks en verde (11 tests E2E).

---

### Tarea 11: Viajes compartidos

Página con los viajes que todavía no salieron, agrupados por día, y "Próximos viajes compartidos" en el inicio. Cada viaje se reserva por WhatsApp con un mensaje que incluye destino, fecha, hora y cantidad de lugares (spec 8.4). Un viaje sin lugares muestra "Completo".

**Archivos:**
- Crear: `src/lib/dominio/viajes.ts` (+ `viajes.test.ts`)
- Crear: `src/componentes/selector-reserva.tsx`, `src/componentes/tarjeta-viaje.tsx`
- Crear: `src/app/[localidad]/viajes/page.tsx`, `src/app/[localidad]/proximos-viajes.tsx`
- Modificar: `src/app/[localidad]/page.tsx`, `e2e/sitio-publico.spec.ts`

**Interfaces:**
- Consume: `listarViajes`, `ahoraEnServidor`, `obtenerLocalidadOFallar` (tarea 4), `mensajeReservaViaje`, `numeroWhatsApp`, `linkWhatsApp`, `linkLlamada` (`@/lib/dominio/contacto`), `formatearPrecio`, `fechaLarga`, `horaCorta`, `capitalizar` (`@/lib/dominio/formato`), `partesLocales`, `aFechaIso`, `instanteDesdeLocal` (`@/lib/dominio/zona-horaria`), `HACIA_ADELANTE`, `TransicionPagina`, `Esqueleto`, `EstadoVacio` (tarea 5), `GuardiaAhora` (tarea 6), `Disponibles` (tarea 7).
- Produce, en `@/lib/dominio/viajes`: `viajesVigentes<T extends { saleAt: string }>(viajes, ahora: Date): T[]`, `agruparPorDia<T extends { saleAt: string }>(viajes, zona): { fecha: string; viajes: T[] }[]`, `textoLugares(libres): string`, `MAXIMO_LUGARES_POR_RESERVA = 4`, `opcionesLugares(libres, maximo?): number[]`. Componentes `<TarjetaViaje viaje localidad zonaHoraria mostrarFecha? />` y `<SelectorReserva … />`.

- [ ] **Paso 1: Tests de los viajes**

Crear `src/lib/dominio/viajes.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { agruparPorDia, opcionesLugares, textoLugares, viajesVigentes } from './viajes'

const AR = 'America/Argentina/Buenos_Aires'

describe('viajesVigentes', () => {
  it('descarta los que ya salieron y ordena por salida', () => {
    const viajes = [
      { id: 'tarde', saleAt: '2026-12-01T20:00:00Z' },
      { id: 'pasado', saleAt: '2026-12-01T10:00:00Z' },
      { id: 'temprano', saleAt: '2026-12-01T13:00:00Z' },
    ]
    expect(viajesVigentes(viajes, new Date('2026-12-01T12:00:00Z')).map((v) => v.id)).toEqual(['temprano', 'tarde'])
  })
})

describe('agruparPorDia', () => {
  it('agrupa por la fecha local de salida', () => {
    const viajes = [
      { id: 'a', saleAt: '2026-12-01T12:00:00Z' }, // 09:00 del 1/12 en Argentina
      { id: 'b', saleAt: '2026-12-02T01:00:00Z' }, // 22:00 del 1/12 en Argentina
      { id: 'c', saleAt: '2026-12-02T10:00:00Z' }, // 07:00 del 2/12
    ]
    expect(agruparPorDia(viajes, AR).map((g) => [g.fecha, g.viajes.map((v) => v.id)])).toEqual([
      ['2026-12-01', ['a', 'b']],
      ['2026-12-02', ['c']],
    ])
  })
})

describe('textoLugares', () => {
  it.each([
    [0, 'Completo'],
    [1, '1 lugar libre'],
    [3, '3 lugares libres'],
  ])('%i → %s', (libres, esperado) => {
    expect(textoLugares(libres)).toBe(esperado)
  })
})

describe('opcionesLugares', () => {
  it('ofrece de 1 a los lugares libres, con un máximo de 4', () => {
    expect(opcionesLugares(0)).toEqual([])
    expect(opcionesLugares(2)).toEqual([1, 2])
    expect(opcionesLugares(6)).toEqual([1, 2, 3, 4])
  })
})
```

Correr: `pnpm test src/lib/dominio/viajes.test.ts`
Esperado: FAIL, no existe `./viajes`.

- [ ] **Paso 2: Implementar los viajes**

Crear `src/lib/dominio/viajes.ts`:

```ts
import { aFechaIso, partesLocales } from './zona-horaria'

/** Viajes que todavía no salieron, del más próximo al más lejano (spec 8.4). */
export function viajesVigentes<T extends { saleAt: string }>(viajes: readonly T[], ahora: Date): T[] {
  return viajes
    .filter((viaje) => Date.parse(viaje.saleAt) > ahora.getTime())
    .sort((a, b) => Date.parse(a.saleAt) - Date.parse(b.saleAt))
}

/** Agrupa viajes YA ORDENADOS por la fecha local de salida. */
export function agruparPorDia<T extends { saleAt: string }>(
  viajes: readonly T[],
  zona: string,
): { fecha: string; viajes: T[] }[] {
  const grupos: { fecha: string; viajes: T[] }[] = []
  for (const viaje of viajes) {
    const fecha = aFechaIso(partesLocales(new Date(viaje.saleAt), zona))
    const ultimo = grupos.at(-1)
    if (ultimo?.fecha === fecha) ultimo.viajes.push(viaje)
    else grupos.push({ fecha, viajes: [viaje] })
  }
  return grupos
}

export function textoLugares(libres: number): string {
  if (libres <= 0) return 'Completo'
  return libres === 1 ? '1 lugar libre' : `${libres} lugares libres`
}

export const MAXIMO_LUGARES_POR_RESERVA = 4

export function opcionesLugares(libres: number, maximo: number = MAXIMO_LUGARES_POR_RESERVA): number[] {
  return Array.from({ length: Math.max(0, Math.min(libres, maximo)) }, (_, indice) => indice + 1)
}
```

Correr: `pnpm test src/lib/dominio/viajes.test.ts`
Esperado: PASS, 6 tests.

- [ ] **Paso 3: Selector de reserva y tarjeta**

Crear `src/componentes/selector-reserva.tsx`:

```tsx
'use client'

import { useId, useState } from 'react'
import { linkLlamada, linkWhatsApp, mensajeReservaViaje, numeroWhatsApp } from '@/lib/dominio/contacto'
import { opcionesLugares } from '@/lib/dominio/viajes'

/** Elegir cuántos lugares y reservar por WhatsApp con el mensaje armado (spec 8.4 y 8.6). */
export function SelectorReserva({
  nombreConductor,
  telefono,
  whatsapp,
  destino,
  saleAt,
  lugaresLibres,
  zonaHoraria,
}: {
  nombreConductor: string
  telefono: string
  whatsapp: string | null
  destino: string
  saleAt: string
  lugaresLibres: number
  zonaHoraria: string
}) {
  const id = useId()
  const [lugares, setLugares] = useState(1)
  const opciones = opcionesLugares(lugaresLibres)

  if (opciones.length === 0) return <p className="font-medium">Completo</p>

  const numero = numeroWhatsApp({ telefono, whatsapp })
  if (!numero) {
    return (
      <a href={linkLlamada(telefono)} className="flex h-11 items-center justify-center rounded-lg bg-acento px-4 font-medium text-white">
        Llamar para reservar<span className="sr-only"> con {nombreConductor}</span>
      </a>
    )
  }

  const mensaje = mensajeReservaViaje({ nombreConductor, destino, saleAt: new Date(saleAt), lugares, zonaHoraria })
  return (
    <div className="flex items-end gap-2">
      <label htmlFor={id} className="flex flex-col text-sm">
        Lugares
        <select
          id={id}
          value={lugares}
          onChange={(evento) => setLugares(Number(evento.target.value))}
          className="mt-1 h-11 rounded-lg border border-black/15 px-3"
        >
          {opciones.map((cantidad) => (
            <option key={cantidad} value={cantidad}>
              {cantidad}
            </option>
          ))}
        </select>
      </label>
      <a
        href={linkWhatsApp(numero, mensaje)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 flex-1 items-center justify-center rounded-lg bg-acento px-4 font-medium text-white"
      >
        Reservar por WhatsApp
      </a>
    </div>
  )
}
```

Crear `src/componentes/tarjeta-viaje.tsx`:

```tsx
import Link from 'next/link'
import { SelectorReserva } from '@/componentes/selector-reserva'
import { HACIA_ADELANTE } from '@/componentes/transicion-pagina'
import type { ViajePublico } from '@/lib/datos/tipos'
import { capitalizar, fechaLarga, formatearPrecio, horaCorta } from '@/lib/dominio/formato'
import { textoLugares } from '@/lib/dominio/viajes'

export function TarjetaViaje({
  viaje,
  localidad,
  zonaHoraria,
  mostrarFecha = false,
}: {
  viaje: ViajePublico
  localidad: string
  zonaHoraria: string
  /** En el inicio no hay encabezado por día: la fecha va en la tarjeta. */
  mostrarFecha?: boolean
}) {
  const sale = new Date(viaje.saleAt)
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {viaje.origen}
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> a </span>
          {viaje.destino}
        </h3>
        <p className="shrink-0 text-lg font-semibold">{horaCorta(sale, zonaHoraria)}</p>
      </div>
      {mostrarFecha ? <p className="text-sm">{capitalizar(fechaLarga(sale, zonaHoraria))}</p> : null}
      <p className="text-sm">
        {formatearPrecio(viaje.precioPorPersona)} por persona · {textoLugares(viaje.lugaresLibres)}
      </p>
      {viaje.puntoEncuentro ? <p className="text-sm opacity-80">Sale de {viaje.puntoEncuentro}</p> : null}
      {viaje.notas ? <p className="text-sm opacity-80">{viaje.notas}</p> : null}
      <p className="text-sm">
        Conductor:{' '}
        <Link href={`/${localidad}/conductores/${viaje.conductor.slug}`} transitionTypes={HACIA_ADELANTE} className="underline">
          {viaje.conductor.nombre}
        </Link>
      </p>
      <SelectorReserva
        nombreConductor={viaje.conductor.nombre}
        telefono={viaje.conductor.telefono}
        whatsapp={viaje.conductor.whatsapp}
        destino={viaje.destino}
        saleAt={viaje.saleAt}
        lugaresLibres={viaje.lugaresLibres}
        zonaHoraria={zonaHoraria}
      />
    </article>
  )
}
```

- [ ] **Paso 4: Página de viajes**

Crear `src/app/[localidad]/viajes/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { TarjetaViaje } from '@/componentes/tarjeta-viaje'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { listarViajes } from '@/lib/datos/viajes'
import { capitalizar, fechaLarga } from '@/lib/dominio/formato'
import { agruparPorDia, viajesVigentes } from '@/lib/dominio/viajes'
import { instanteDesdeLocal } from '@/lib/dominio/zona-horaria'
import { ahoraEnServidor } from '@/lib/tiempo'

export const metadata: Metadata = { title: 'Viajes compartidos' }

type Props = PageProps<'/[localidad]/viajes'>

export default function PaginaViajes({ params }: Props) {
  return (
    <TransicionPagina>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Viajes compartidos</h1>
        <p className="text-sm opacity-80">Viajes con lugares para compartir. Reservás por WhatsApp con el conductor.</p>
        <Suspense fallback={<Esqueleto className="h-72" />}>
          <Viajes params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  )
}

async function Viajes({ params }: Pick<Props, 'params'>) {
  const { localidad: slug } = await params
  const localidad = await obtenerLocalidadOFallar(slug)
  // El caché puede tener viajes que ya salieron: se filtra con la hora del request.
  const [viajes, ahora] = await Promise.all([listarViajes(localidad.id), ahoraEnServidor()])
  const vigentes = viajesVigentes(viajes, ahora)
  const zona = localidad.config.zonaHoraria

  if (vigentes.length === 0) {
    return (
      <EstadoVacio titulo="No hay viajes compartidos publicados">Cuando un conductor publique uno, va a aparecer acá.</EstadoVacio>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {agruparPorDia(vigentes, zona).map(({ fecha, viajes: delDia }) => (
        <section key={fecha} aria-labelledby={`dia-${fecha}`} className="flex flex-col gap-3">
          <h2 id={`dia-${fecha}`} className="text-lg font-semibold">
            {capitalizar(fechaLarga(instanteDesdeLocal(fecha, 12 * 60, zona), zona))}
          </h2>
          <ul className="flex flex-col gap-3">
            {delDia.map((viaje) => (
              <li key={viaje.id}>
                <TarjetaViaje viaje={viaje} localidad={localidad.slug} zonaHoraria={zona} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
```

- [ ] **Paso 5: Próximos viajes en el inicio**

Crear `src/app/[localidad]/proximos-viajes.tsx`:

```tsx
import Link from 'next/link'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { TarjetaViaje } from '@/componentes/tarjeta-viaje'
import type { Localidad } from '@/lib/datos/tipos'
import { listarViajes } from '@/lib/datos/viajes'
import { viajesVigentes } from '@/lib/dominio/viajes'
import { ahoraEnServidor } from '@/lib/tiempo'

const CANTIDAD = 3

/** Va dentro de <Suspense>: filtra con la hora del request. */
export async function ProximosViajes({ localidad }: { localidad: Localidad }) {
  const [viajes, ahora] = await Promise.all([listarViajes(localidad.id), ahoraEnServidor()])
  const proximos = viajesVigentes(viajes, ahora).slice(0, CANTIDAD)
  return (
    <section aria-labelledby="titulo-viajes" className="flex flex-col gap-3">
      <h2 id="titulo-viajes" className="text-lg font-semibold">
        Próximos viajes compartidos
      </h2>
      {proximos.length === 0 ? (
        <EstadoVacio titulo="No hay viajes compartidos publicados" />
      ) : (
        <ul className="flex flex-col gap-3">
          {proximos.map((viaje) => (
            <li key={viaje.id}>
              <TarjetaViaje viaje={viaje} localidad={localidad.slug} zonaHoraria={localidad.config.zonaHoraria} mostrarFecha />
            </li>
          ))}
        </ul>
      )}
      <Link href={`/${localidad.slug}/viajes`} className="text-sm underline">
        Ver todos los viajes
      </Link>
    </section>
  )
}
```

Reemplazar `src/app/[localidad]/page.tsx` completo (versión final del inicio):

```tsx
import { Suspense, ViewTransition } from 'react'
import { Esqueleto } from '@/componentes/esqueleto'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { Disponibles } from './disponibles'
import { GuardiaAhora } from './guardia-ahora'
import { ProximosViajes } from './proximos-viajes'

export default function Inicio({ params }: PageProps<'/[localidad]'>) {
  return (
    <TransicionPagina>
      <Suspense fallback={<Esqueleto className="mt-4 h-8 w-56" />}>
        <ContenidoInicio params={params} />
      </Suspense>
    </TransicionPagina>
  )
}

async function ContenidoInicio({ params }: Pick<PageProps<'/[localidad]'>, 'params'>) {
  const { localidad: slug } = await params
  const localidad = await obtenerLocalidadOFallar(slug)
  return (
    <div className="flex flex-col gap-8 py-4">
      <h1 className="text-2xl font-semibold">Remises en {localidad.nombre}</h1>

      <section aria-labelledby="titulo-guardia" className="flex flex-col gap-3">
        <h2 id="titulo-guardia" className="text-lg font-semibold">
          De guardia ahora
        </h2>
        {/* La guardia depende de la hora: es un hueco dinámico. El esqueleto se va y el contenido aparece. */}
        <Suspense
          fallback={
            <ViewTransition exit="desaparecer">
              <Esqueleto className="h-44" />
            </ViewTransition>
          }
        >
          <ViewTransition enter="aparecer" default="none">
            <GuardiaAhora localidad={localidad} />
          </ViewTransition>
        </Suspense>
      </section>

      <Suspense fallback={<Esqueleto className="h-40" />}>
        <Disponibles localidad={localidad} />
      </Suspense>

      <Suspense fallback={<Esqueleto className="h-48" />}>
        <ProximosViajes localidad={localidad} />
      </Suspense>
    </div>
  )
}
```

- [ ] **Paso 6: E2E de viajes**

Agregar al final de `e2e/sitio-publico.spec.ts`:

```ts
test('un viaje compartido se reserva por WhatsApp con la cantidad de lugares elegida', async ({ page }) => {
  await page.goto('/totoras/viajes')
  await expect(page.getByRole('heading', { level: 1, name: 'Viajes compartidos' })).toBeVisible()

  // El seed publica 3 viajes de Bruno Totoras → Rosario; el primero tiene 4 lugares libres.
  const primero = page.getByRole('article').first()
  await expect(primero).toContainText('Rosario')
  await primero.getByLabel('Lugares').selectOption('2')
  await expect(primero.getByRole('link', { name: 'Reservar por WhatsApp' })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/5493476000102\?text=.*quiero%20reservar%202%20lugares%20para%20el%20viaje%20a%20Rosario/,
  )
})

test('el inicio muestra los próximos viajes compartidos', async ({ page }) => {
  await page.goto('/totoras')
  const viajes = page.getByRole('region', { name: 'Próximos viajes compartidos' })
  await expect(viajes.getByRole('article')).toHaveCount(3)
})
```

- [ ] **Paso 7: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
pnpm start --port 3100 &
sleep 3
curl -s http://localhost:3100/totoras/viajes | grep -o 'Reservar por WhatsApp' | wc -l
curl -s http://localhost:3100/totoras | grep -o 'Próximos viajes compartidos' | head -1
kill %1
```

Esperado: todo en verde; `3` links de reserva y la sección en el inicio.

- [ ] **Paso 8: Commit y CI**

```bash
git add src e2e/sitio-publico.spec.ts
git commit -m "feat: agregar los viajes compartidos con reserva por WhatsApp

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: 3 checks en verde (13 tests E2E).

---

### Tarea 12: Tarifas de referencia

Tarifa base de la localidad por destino, con su antigüedad. Página estática: usa la hora de referencia cacheada.

**Archivos:**
- Crear: `src/app/[localidad]/tarifas/page.tsx`
- Modificar: `e2e/sitio-publico.spec.ts`

**Interfaces:**
- Consume: `obtenerTarifas`, `horaDeReferencia`, `obtenerLocalidadOFallar` (tarea 4), `resolverTarifas` (`@/lib/dominio/tarifas`), `ListaTarifas` (tarea 9), `TransicionPagina`, `Esqueleto`, `EstadoVacio` (tarea 5).
- Produce: la ruta `/[localidad]/tarifas`.

- [ ] **Paso 1: E2E de tarifas (primero el test)**

Agregar al final de `e2e/sitio-publico.spec.ts`:

```ts
test('la página de tarifas muestra la tarifa base de cada destino', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Tarifas' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tarifas de referencia' })).toBeVisible()

  // Tarifas base del seed: Dentro del pueblo 3.000, Rosario 45.000, Aeropuerto de Rosario 55.000, Cañada de Gómez 20.000.
  await expect(page.getByRole('term')).toHaveText(['Dentro del pueblo', 'Rosario', 'Aeropuerto de Rosario', 'Cañada de Gómez'])
  await expect(page.getByRole('definition').nth(1)).toContainText('45.000')
  await expect(page.getByRole('definition').first()).toContainText('Actualizado hoy')
})
```

Este test corre en CI (no en la Mac), así que el ciclo rojo-verde se ve con `curl` en el paso 3.

- [ ] **Paso 2: Página de tarifas**

Crear `src/app/[localidad]/tarifas/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { ListaTarifas } from '@/componentes/lista-tarifas'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { obtenerTarifas } from '@/lib/datos/tarifas'
import { resolverTarifas } from '@/lib/dominio/tarifas'
import { horaDeReferencia } from '@/lib/tiempo'

export const metadata: Metadata = { title: 'Tarifas' }

type Props = PageProps<'/[localidad]/tarifas'>

export default function PaginaTarifas({ params }: Props) {
  return (
    <TransicionPagina>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Tarifas de referencia</h1>
        <p className="text-sm opacity-80">
          Precios base de la localidad. Cada conductor puede tener su propio precio: lo ves en su perfil.
        </p>
        <Suspense fallback={<Esqueleto className="h-56" />}>
          <Tarifas params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  )
}

async function Tarifas({ params }: Pick<Props, 'params'>) {
  const { localidad: slug } = await params
  const localidad = await obtenerLocalidadOFallar(slug)
  const [{ destinos, tarifas }, referencia] = await Promise.all([obtenerTarifas(localidad.id), horaDeReferencia()])
  const base = tarifas.filter((tarifa) => tarifa.conductorId === null)

  if (destinos.length === 0 || base.length === 0) return <EstadoVacio titulo="Todavía no hay tarifas cargadas" />

  const filas = resolverTarifas(
    destinos.map((destino) => destino.id),
    [],
    base,
  )
  return <ListaTarifas destinos={destinos} filas={filas} referencia={referencia} marcarReferencia={false} />
}
```

- [ ] **Paso 3: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
pnpm start --port 3100 &
sleep 3
curl -s http://localhost:3100/totoras/tarifas | grep -oE 'Aeropuerto de Rosario|55\.000' | sort -u
kill %1
```

Esperado: todo en verde; en la tabla del build, `/[localidad]/tarifas` figura prerenderizada (estática) y el `curl` imprime `55.000` y `Aeropuerto de Rosario`.

- [ ] **Paso 4: Commit y CI**

```bash
git add src e2e/sitio-publico.spec.ts
git commit -m "feat: agregar la página de tarifas de referencia

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: 3 checks en verde (14 tests E2E).

---

### Tarea 13: App instalable

`manifest.webmanifest` con íconos, `display: standalone` y color del tema (spec 10.4). Sin service worker. Los íconos son **provisorios** (la inicial sobre el color de acento) hasta la etapa `/design`: se generan con `ImageResponse` en rutas con nombre fijo (`/icono-192.png`, `/icono-512.png`), porque las de `app/icon.tsx` llevan un hash en la URL y el manifest necesita rutas estables.

**Archivos:**
- Crear: `src/lib/config/icono.tsx`, `src/app/icono-192.png/route.ts`, `src/app/icono-512.png/route.ts`, `src/app/apple-icon.tsx`, `src/app/manifest.ts`
- Crear: `e2e/instalable.spec.ts`
- Modificar: `src/lib/config/app.ts`, `src/app/layout.tsx`

**Interfaces:**
- Consume: `NOMBRE_APP`, `LOCALIDAD_POR_DEFECTO` (`@/lib/config/app`).
- Produce: `COLOR_TEMA` y `COLOR_FONDO` en `@/lib/config/app`; `dibujarIcono(tamano: number): ImageResponse` en `@/lib/config/icono`; las rutas `/manifest.webmanifest`, `/icono-192.png`, `/icono-512.png` y el `apple-icon`.

- [ ] **Paso 1: E2E de la instalación (primero el test)**

Crear `e2e/instalable.spec.ts`:

```ts
import { expect, test } from '@playwright/test'
import { COLOR_TEMA, LOCALIDAD_POR_DEFECTO } from '../src/lib/config/app'

test('el manifest permite instalar la app y sus íconos son PNG', async ({ request }) => {
  const respuesta = await request.get('/manifest.webmanifest')
  expect(respuesta.ok()).toBe(true)
  const manifest: { display: string; start_url: string; lang: string; icons: { src: string; sizes: string }[] } =
    await respuesta.json()
  expect(manifest).toMatchObject({ display: 'standalone', start_url: `/${LOCALIDAD_POR_DEFECTO}`, lang: 'es-AR' })
  expect(manifest.icons.map((icono) => icono.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))

  for (const icono of manifest.icons) {
    const imagen = await request.get(icono.src)
    expect(imagen.ok()).toBe(true)
    expect(imagen.headers()['content-type']).toBe('image/png')
  }
})

test('las páginas enlazan el manifest y declaran el color del tema', async ({ page }) => {
  await page.goto('/totoras')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', /\/manifest\.webmanifest/)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', COLOR_TEMA)
})
```

- [ ] **Paso 2: Colores del tema**

En `src/lib/config/app.ts`, agregar al final:

```ts
/** PROVISORIOS hasta la etapa /design. Deben coincidir con --color-acento y --color-fondo de globals.css. */
export const COLOR_TEMA = '#2563eb'
export const COLOR_FONDO = '#ffffff'
```

- [ ] **Paso 3: Íconos**

Crear `src/lib/config/icono.tsx`:

```tsx
import { ImageResponse } from 'next/og'
import { COLOR_TEMA, NOMBRE_APP } from './app'

/**
 * Ícono PROVISORIO hasta la etapa /design: la inicial de la app sobre el color del tema.
 * Sirve también como "maskable": el contenido queda dentro de la zona segura (el 80 % central).
 */
export function dibujarIcono(tamano: number): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: COLOR_TEMA,
          color: '#ffffff',
          fontSize: Math.round(tamano * 0.5),
          fontWeight: 700,
        }}
      >
        {NOMBRE_APP.charAt(0).toUpperCase()}
      </div>
    ),
    { width: tamano, height: tamano },
  )
}
```

Crear `src/app/icono-192.png/route.ts`:

```ts
import { dibujarIcono } from '@/lib/config/icono'

export function GET() {
  return dibujarIcono(192)
}
```

Crear `src/app/icono-512.png/route.ts`:

```ts
import { dibujarIcono } from '@/lib/config/icono'

export function GET() {
  return dibujarIcono(512)
}
```

Crear `src/app/apple-icon.tsx`:

```tsx
import { dibujarIcono } from '@/lib/config/icono'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return dibujarIcono(180)
}
```

- [ ] **Paso 4: Manifest**

Crear `src/app/manifest.ts`:

```ts
import type { MetadataRoute } from 'next'
import { COLOR_FONDO, COLOR_TEMA, LOCALIDAD_POR_DEFECTO, NOMBRE_APP } from '@/lib/config/app'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: NOMBRE_APP,
    short_name: NOMBRE_APP,
    description: 'Remises, guardias y viajes compartidos de tu pueblo.',
    lang: 'es-AR',
    start_url: `/${LOCALIDAD_POR_DEFECTO}`,
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: COLOR_FONDO,
    theme_color: COLOR_TEMA,
    icons: [
      { src: '/icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
```

- [ ] **Paso 5: Color del tema y metadatos de iOS en el layout raíz**

Reemplazar `src/app/layout.tsx` completo:

```tsx
import type { Metadata, Viewport } from 'next'
import { COLOR_TEMA, NOMBRE_APP } from '@/lib/config/app'
import './globals.css'

export const metadata: Metadata = {
  title: { default: NOMBRE_APP, template: `%s · ${NOMBRE_APP}` },
  description: 'Remises, guardias y viajes compartidos de tu pueblo.',
  applicationName: NOMBRE_APP,
  appleWebApp: { capable: true, title: NOMBRE_APP, statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: COLOR_TEMA,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Paso 6: Verificar**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm build
pnpm start --port 3100 &
sleep 3
curl -s http://localhost:3100/manifest.webmanifest
curl -sI http://localhost:3100/icono-192.png | grep -i '^content-type'
curl -sI http://localhost:3100/icono-512.png | grep -i '^content-type'
curl -s http://localhost:3100/totoras | grep -oE '<meta name="theme-color" content="[^"]+"' | head -1
kill %1
```

Esperado: el manifest en JSON con `"display":"standalone"`, los dos íconos con `content-type: image/png` y el `theme-color` en `#2563eb`.

- [ ] **Paso 7: Commit y CI**

```bash
git add src e2e/instalable.spec.ts
git commit -m "feat: hacer la app instalable con manifest e íconos provisorios

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Esperado: 3 checks en verde (16 tests E2E).

---

### Tarea 14: Accesibilidad, revisión de animaciones y verificación final

**Archivos:**
- Crear: `e2e/accesibilidad.spec.ts`
- Modificar: `package.json` y `pnpm-lock.yaml` (`@axe-core/playwright`), este plan y `docs/superpowers/plans/2026-11-29-plan-1-fundaciones.md` (hoja de ruta)

**Interfaces:**
- Consume: todas las rutas públicas.
- Produce: el plan 2 cerrado, con las notas para la etapa `/design` y el plan 3.

- [ ] **Paso 1: axe en cada página pública**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm add -D -E @axe-core/playwright@4.14.1
```

Crear `e2e/accesibilidad.spec.ts`:

```ts
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const RUTAS = [
  '/totoras',
  '/totoras/guardias',
  '/totoras/conductores',
  '/totoras/conductores/ana-perez',
  '/totoras/viajes',
  '/totoras/tarifas',
  '/totoras/conductores/no-existe',
]

for (const ruta of RUTAS) {
  test(`${ruta} no tiene problemas de accesibilidad detectables (WCAG 2.2 AA)`, async ({ page }) => {
    await page.goto(ruta)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    // Esperar a que terminen de llegar los huecos dinámicos (guardia, disponibles, viajes).
    await page.waitForLoadState('networkidle')

    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodos)`)).toEqual([])
  })
}
```

Si axe marca contraste en algo de los tokens provisorios, corregirlo con la combinación más simple que pase (por ejemplo, texto `text-texto` sobre fondos tenues) y anotarlo para `/design`. No desactivar reglas.

- [ ] **Paso 2: Revisar las animaciones**

Con las skills `review-animations` y `improve-animations` (en `.claude/skills/`), revisar `src/app/globals.css` (bloque de View Transitions), `src/componentes/transicion-pagina.tsx`, `src/componentes/avatar-conductor.tsx` y `src/componentes/disponibles-ahora.tsx`. Criterios de la spec (10.3): solo `transform` y `opacity`, de 150 a 300 ms, nada bloquea la interacción, `prefers-reduced-motion` las apaga, y sin soporte de View Transitions todo funciona igual. Aplicar solo correcciones que cumplan esos criterios; lo estético queda para `/design`.

Comprobar a mano en un build de producción (las transiciones dependen del prefetch, que no corre en `next dev`):

```bash
pnpm build && pnpm start --port 3100
```

Abrir `http://localhost:3100/totoras/conductores` con las herramientas de Chrome (MCP `chrome-devtools`, emulando un celular) y verificar: tarjeta → perfil desliza hacia adelante con la foto como elemento compartido; "Volver a conductores" desliza hacia atrás; las pestañas de la navegación inferior no deslizan; con "Emulate CSS prefers-reduced-motion: reduce" no hay animación. Cortar el servidor al terminar.

- [ ] **Paso 3: Verificación completa**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm db:test
pnpm db:advisors
pnpm build
git status --short
```

Esperado:
- `lint` y `typecheck` sin errores.
- Vitest en verde: los 98 del plan 1 más unos 105 nuevos (anotar el número exacto abajo).
- pgTAP: `116 tests en verde, 0 archivo(s) con fallas.`
- Advisors de seguridad sin WARN ni ERROR.
- Build sin errores. En la tabla de rutas: `/[localidad]` y sus páginas prerenderizadas para `totoras` (con huecos dinámicos en inicio, guardias, conductores y viajes); el perfil y tarifas, estáticos.
- `git status` muestra solo el `package.json`/`pnpm-lock.yaml` del paso 1 y `e2e/accesibilidad.spec.ts`.

- [ ] **Paso 4: Revisar contra la spec**

Confirmar que estas secciones tienen implementación y tests:
- 3.1, 3.2, 3.3 y 3.7: directorio público, guardia y disponibles en tiempo real, contacto, instalable.
- 6: rutas públicas (`/`, `/[localidad]`, `/guardias`, `/conductores`, `/conductores/[slug]`, `/viajes`, `/tarifas`).
- 8.1 (turno actual y próxima guardia), 8.3 (tarifas), 8.4 (viajes), 8.5 (guardias con conductores no visibles), 8.6 (contacto).
- 10.2 y 10.3: View Transitions con tipos, elemento compartido, listas y `prefers-reduced-motion`.
- 11: errores sin datos crudos, estados vacíos, "reconectando".
- 13: E2E de inicio → perfil → WhatsApp, tiempo real, viajes y axe.

- [ ] **Paso 5: Cerrar el plan**

En este archivo, marcar el plan 2 como **Completado (fecha)** en la hoja de ruta, con la cantidad de tests (Vitest, pgTAP y E2E), y completar la sección "Notas de la ejecución" con cualquier desvío. En `docs/superpowers/plans/2026-11-29-plan-1-fundaciones.md`, actualizar la fila del plan 2 de su hoja de ruta igual, y la de `/design` a **Siguiente**.

- [ ] **Paso 6: Commit, CI y PR listo para revisión**

```bash
git add -A e2e package.json pnpm-lock.yaml src docs
git commit -m "test: verificar la accesibilidad del sitio público con axe y cerrar el plan 2

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
gh pr ready
```

Esperado: 3 checks en verde con 23 tests E2E. El PR queda listo para que **el usuario** lo revise y lo mergee (no mergearlo sin su aprobación).

---

## Notas para la etapa `/design`

- Tokens provisorios en uso: `bg-fondo`, `text-texto`, `acento` (`globals.css`) y `COLOR_TEMA`/`COLOR_FONDO` (`src/lib/config/app.ts`, deben coincidir). Los íconos (`src/lib/config/icono.tsx`) son provisorios.
- Las clases de transición (`nav-forward`, `nav-back`, `morph`, `aparecer`, `desaparecer`) y sus keyframes están en `globals.css`; los tokens de movimiento (`--duracion-*`, `--curva-*`) siguen siendo los del plan 1.
- Pendientes de la spec 10.2 que quedan para `/design`: aparición de secciones con `animation-timeline: view()`, microinteracciones de estado presionado y los gestos con Motion (bottom sheet).
- Componentes a rediseñar sin cambiar su contrato: `TarjetaConductor`, `TarjetaViaje`, `BotonesContacto`, `AvatarConductor`, `NavegacionLocalidad`, `FiltroServicios`, `ListaTarifas`, la agenda de guardias, `Esqueleto` y `EstadoVacio`.
- Tipografía: todavía la del sistema (no hay `next/font`).

## Notas para el plan 3

- **Qué tag invalida cada Server Action** (`updateTag` en Server Actions, para leer lo propio recién escrito; `revalidateTag(tag, 'max')` en otros contextos):
  - Perfil del conductor (nombre, foto, teléfonos, vehículo, servicios): `tags.conductor(id)`, `tags.conductores(localidadId)` y también `tags.guardias(localidadId)`, porque `turnos_publicos()` devuelve nombre y teléfono.
  - Disponibilidad: `tags.disponibilidades(localidadId)`. Los navegadores abiertos se enteran por Realtime.
  - Tarifas propias: `tags.tarifas(localidadId)`.
  - Viajes compartidos (publicar, duplicar, editar lugares, cancelar): `tags.viajes(localidadId)`.
  - Reclamar una invitación (el conductor pasa a visible): `tags.conductores`, `tags.conductor`, `tags.guardias`, `tags.tarifas`, `tags.viajes` y `tags.disponibilidades` de su localidad, porque la visibilidad cambia lo que RLS deja ver en todas.
- **Plan 4 (admin):** la grilla de guardias invalida `tags.guardias`; destinos y tarifa base, `tags.tarifas`; alta, aprobación, suspensión y visibilidad, lo mismo que "reclamar una invitación".
- **`proxy.ts`:** limitar el `matcher` a `/panel`, `/admin`, `/ingresar`, `/registro`, `/reclamar` y el callback de OAuth. Las páginas públicas no leen cookies y deben seguir cacheables.
- Las páginas del panel van a leer `params` y cookies: aplicar el mismo patrón de `<Suspense>` que acá.
- El `pnpm db:seed` vacía `localidades` en cascada, así que borra también los conductores de usuarios de prueba: el seed de los usuarios E2E del plan 3 tiene que ir en el mismo `seed.sql`.
- Realtime no aplica RLS a los DELETE: no publicar en Realtime ninguna tabla con datos privados.
- `obtenerLocalidadOFallar(slug)` y `esSlugValido(slug)` sirven también para `/registro` y `/reclamar`.

## Notas de la ejecución

Ejecutado el 2026-11-29 con subagentes en paralelo, cada uno en su worktree, y mergeado en `plan-2/sitio-publico`:
- Tarea 1 sola; tareas 4 a 8 en cadena; después 9 + 12, 10, 11 y 13 en paralelo; la 14, al final.
- El código se aplicó tal cual en todas las tareas.

**Estado:**
- Vitest: **203 tests** en verde. Lint y typecheck sin errores.
- `next build` (Turbopack) y `next start` andan contra un PostgREST falso con datos parecidos al seed.
- El perfil y `/totoras/tarifas` salen estáticos; inicio, guardias, conductores y viajes tienen huecos dinámicos.
- Lighthouse móvil (Chrome DevTools):
  - Inicio: accesibilidad 100. Best practices 92 por el WebSocket de Realtime, que el PostgREST falso no tiene. SEO 91 porque falta `robots.txt`.
  - Perfil y guardias: 100 en las cuatro categorías.
- Navegación directorio → perfil sin errores en consola.

**Pendiente (depende del usuario):**
- **Tarea 2:** crear el proyecto de desarrollo, `pnpm db:push` (6 migraciones, incluida `realtime_disponibilidades`), `pnpm db:seed`, `pnpm db:test` (se esperan **116** tests pgTAP), advisors, tipos y `pnpm env:local`.
- **Tarea 3:** el repo de GitHub, los secretos y el CI. Recién ahí corren los **23 E2E** (smoke 3, sitio público 9, tiempo real 2, instalable 2, axe 7), que están escritos pero nunca se ejecutaron.
- **Tarea 14, paso 2:** la revisión fina de las animaciones con `review-animations` / `improve-animations` queda para la etapa `/design`. Las transiciones funcionan, pero el estilo es provisorio.

**Desvíos y hallazgos:**
- Tarea 1, paso 17: pnpm 11 no acepta `:` en `pnpm pkg set scripts.db:push=…`; hay que usar `'scripts["db:push"]=…'`. Ya está corregido arriba.
- Decisión 6: el 404 dentro de `<Suspense>` puede responder 200 con `noindex`. Ya está precisada arriba.
- React parte el HTML con `<!-- -->` cuando mezcla texto y expresiones. Los `grep` de verificación buscan solo la parte fija.
- Para el plan 5: agregar `src/app/robots.ts` (Lighthouse SEO).
