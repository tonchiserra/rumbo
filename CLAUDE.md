@AGENTS.md

# transporte

App web mobile first de remises para pueblos (empieza en Totoras, Santa Fe). Proyecto personal.

- Spec: `docs/superpowers/specs/2026-11-29-transporte-mvp-design.md`
- Planes: `docs/superpowers/plans/`

## Comandos

- `pnpm dev`: servidor de desarrollo. Antes, `pnpm db:start` y `pnpm env:local`.
- `pnpm test`: tests unitarios (Vitest).
- `pnpm typecheck` y `pnpm lint`.
- `pnpm db:start`, `pnpm db:stop`, `pnpm db:reset`: Supabase local (Docker). `db:start` excluye Studio, logflare, vector, imgproxy, edge-runtime, mailpit y supavisor para ahorrar disco.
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
