@AGENTS.md

# transporte

App web mobile first de remises para pueblos (empieza en Totoras, Santa Fe). Proyecto personal.

- Spec: `docs/superpowers/specs/2026-11-29-transporte-mvp-design.md`
- Planes: `docs/superpowers/plans/`

## Comandos

- `pnpm dev`: servidor de desarrollo, contra el proyecto de Supabase de **desarrollo en la nube**.
- `pnpm test`: tests unitarios (Vitest).
- `pnpm typecheck` y `pnpm lint`.
- Base de datos: **solo Supabase en la nube** (proyecto de desarrollo). Credenciales en `.env.db` (ver `.env.db.example`; no se commitea).
  - `pnpm db:push`: aplica las migraciones (`--dry-run` para ver cuáles; `--yes` para confirmar).
  - `pnpm db:seed`: vuelve a cargar los datos ficticios (vacía las tablas antes).
  - `pnpm db:test`: tests pgTAP con el runner propio (`scripts/pgtap.mjs`), sin Docker.
  - `pnpm db:advisors` y `pnpm db:types`.
  - `pnpm env:local`: genera `.env.local` con la URL y la clave publicable.
  - Todos los scripts se niegan a correr contra otro proyecto que no sea el de desarrollo.
- `pnpm test:e2e`: Playwright. **Corre solo en CI (GitHub Actions)**: en la Mac no hay navegadores instalados a propósito, por falta de espacio. No ejecutar `playwright install` localmente.

## Reglas

- **Nunca usar Supabase local ni Docker.** Migraciones, tipos, advisors y tests van contra el proyecto de desarrollo en la nube. Producción es otro proyecto: nunca recibe seed ni tests pgTAP.
- UI, identificadores de dominio y commits en español rioplatense.
- TypeScript fijo en 6.0.3 (typescript-eslint no soporta TS 7).
- Nunca usar la clave secreta de Supabase en el código de la app.
- Toda tabla nueva: RLS + GRANT explícitos + tests pgTAP.
- Funciones SECURITY DEFINER: `set search_path = ''` y GRANT EXECUTE explícito.
- Lecturas anónimas de `conductores`: listar columnas, nunca `select *`.
- Solo datos ficticios en desarrollo.
- Tokens visuales provisorios hasta la etapa /design.
