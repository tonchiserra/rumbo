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

## Deployment

- Vercel project `rumbo-ar` (https://rumbo-ar.vercel.app; Hobby, functions in `gru1`, `vercel.ts`) deploys production from `main` against the Supabase project `rumbo-produccion`. There are no PRs and no previews: everything goes to `main`. Vercel CLI 66.6.0 installed globally; `.vercel/` is gitignored.
- **Release flow (automatic, no approvals):** push to `main` → CI (lint, types, unit tests) and the "Production database" workflow (`.github/workflows/production.yml`) start on their own → it applies the migrations and runs the read-only privilege checks, the Auth check and the advisors → the job "Migrate production" passes and Vercel (Deployment Checks) assigns the production domain to the new deployment. The `production` environment has no reviewers: it only limits its secret (the production access token) to `main`.
- Migrations follow expand/contract: each one keeps the deployed app working (a rollback or Force Promote skips the hold).
- Production Auth settings are code in `supabase/production/config.jsonc` (Site URL, redirect URLs, password rules); the file says how to review its diff and push it. SSL is enforced on the production database.
- A daily private Vercel Schedule (`supabase-keep-alive`, `src/app/api/keep-alive/route.ts`) pings both Supabase projects so the free plan does not pause them.
- No pull requests: Dependabot version updates are off (no `.github/dependabot.yml`) and automatic security fixes are off. GitHub vulnerability alerts are on; dependencies are updated straight on `main`.
- Real data for production (towns, services, bus schedules, drivers…) is written as reviewed SQL in `supabase/production/` and applied by the agent with `pnpm exec supabase db query --remote=<SUPABASE_PROD_REF> -f <file> --yes`, only when the owner asks for that data to be loaded (owner's decision, 2026-11-30).

## Rules

- **Never use local Supabase or Docker.** Migrations, types, advisors and tests run against the cloud development project. Production is a separate project: it never gets seed data or pgTAP tests.
- TypeScript pinned to 6.0.3 (typescript-eslint does not support TS 7).
- Never use the Supabase secret key in app code.
- Every new table: RLS + explicit GRANTs + pgTAP tests.
- SECURITY DEFINER functions: `set search_path = ''` and explicit GRANT EXECUTE.
- Anonymous reads of `drivers`: list columns, never `select *`.
- Fake data only in development.
- **Production database:** migrations only through the "Production database" workflow, which runs `scripts/production.mjs` with the production access token (environment secret). Never the database password, never seed data or pgTAP. Reference and real data: see "Deployment".
- Visual tokens are provisional until the /design stage.
