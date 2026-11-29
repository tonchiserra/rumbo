@AGENTS.md

# Rumbo

Mobile-first web app for local taxi services ("remises") in small towns, starting with Totoras, Santa Fe (Argentina). Personal project.

- Spec: `docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md`
- Plans: `docs/superpowers/plans/`
- Glossary and naming (Spanish UI ↔ English code, exact DB names): `docs/glossary.md`

## Language

- **Code is in English:** identifiers, file and folder names, database objects, comments, test names, scripts, environment variables, CI, commit messages (Conventional Commits) and documentation.
- **Only what the end user sees is in Spanish (rioplatense):** UI copy, page titles, WhatsApp messages, user-facing error messages and user-visible URLs (`/totoras/guardias`).
- Follow `docs/glossary.md` for every domain name. Do not invent alternative translations.

## Commands

- `pnpm dev`: dev server, against the **cloud development** Supabase project.
- `pnpm test`: unit tests (Vitest).
- `pnpm typecheck` and `pnpm lint`.
- Database: **cloud Supabase only** (development project). Credentials live in `.env.db` (see `.env.db.example`; never committed).
  - `pnpm db:push`: applies migrations (`--dry-run` to list them, `--yes` to confirm).
  - `pnpm db:seed`: reloads the fake data (truncates first). With `E2E_PASSWORD` in `.env.db` it also creates the E2E test users (`admin@test.local`, `ana@test.local`, `new@test.local`).
  - `pnpm db:test`: pgTAP tests with our own runner (`scripts/pgtap.mjs`), no Docker.
  - `pnpm db:advisors`: security and performance advisors; fails on any WARN/ERROR not listed, with a reason, in `supabase/advisors-allowlist.json` (key `object`: a function or a table, or `entity` for a project-level setting such as `Auth`).
  - `pnpm db:verify`: read-only privilege checks (`supabase/checks/privileges.sql`). The production workflow runs the same file against production.
  - `pnpm db:types`: regenerates `src/lib/supabase/database.types.ts` from the development project.
  - Auth settings of the development project are code in `supabase/config.jsonc` (it only declares what we manage). Review `pnpm exec supabase config diff --remote=<SUPABASE_DEV_REF>` before `pnpm exec supabase config push --remote=<SUPABASE_DEV_REF> --yes`, then run `pnpm db:advisors`.
  - `pnpm env:local`: writes `.env.local` with the URL and the publishable key.
  - Every script refuses to run against any project other than development.
- `pnpm test:e2e`: Playwright. **Runs only in CI (GitHub Actions)**: browsers are deliberately not installed on this Mac (low disk space). Never run `playwright install` locally.

## Rules

- **Never use local Supabase or Docker.** Migrations, types, advisors and tests run against the cloud development project. Production is a separate project: it never gets seed data or pgTAP tests.
- TypeScript pinned to 6.0.3 (typescript-eslint does not support TS 7).
- Never use the Supabase secret key in app code.
- Every new table: RLS + explicit GRANTs + pgTAP tests.
- SECURITY DEFINER functions: `set search_path = ''` and explicit GRANT EXECUTE.
- Anonymous reads of `drivers`: list columns, never `select *`.
- Fake data only in development.
- Visual tokens are provisional until the /design stage.
