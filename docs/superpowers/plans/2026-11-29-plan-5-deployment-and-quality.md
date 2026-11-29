# Plan 5: Deployment and quality (implementation)

> **Update (2026-11-29), after this plan was written:** the repository was created **public** (`github.com/tonchiserra/rumbo`), and plan 2's CI is already in `.github/workflows/ci.yml` (green: 23 E2E, 125 pgTAP). Public repos get GitHub environments with required reviewers for free, so task 6 should use a `production` environment with the user as required reviewer, triggered on push to `main` (spec 14), instead of the manual `workflow_dispatch` approval. Task 1 is mostly done: what remains is the `SUPABASE_DEV_ACCESS_TOKEN` secret (migrations and advisors are skipped in CI until it exists) and `E2E_PASSWORD` from plan 3.

> **Update (2026-11-29), sign-in:** the user dropped Google. Sign-in is native Supabase **email + password** in both projects (spec 9.1; plan 3, "Update (2026-11-29)" before its task 5). Wherever this plan says "Google sign-in only", "no password sign-in" or `/auth/callback` (tasks 6, 7, 13, 14 and 15, the launch checklist and the open questions), read: email provider **on** with confirmations, at least 10 characters with letters and digits, anonymous sign-ins off, no Google provider, email links back to `/auth/confirmar`, and CSP `form-action` stays `'self'`. Production needs a **custom SMTP** (decision pending): Supabase's default one only delivers to the organization's members, about 2 emails per hour.


> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/` (`AGENTS.md`). Before touching SQL, load the `supabase` and `supabase-postgres-best-practices` skills. Before touching Vercel configuration, load `vercel:vercel-schedules`, `vercel:env-vars`, `vercel:vercel-cli` and `vercel:deployments-cicd`. Before committing a workflow, review it with `gha-security-review`.

**Goal:** put Rumbo in production on Vercel Hobby (`gru1`) and a second Supabase project, with migrations applied from CI, a safe production path, performance budgets, a daily keep-alive, dependency updates, observability and a final security pass, ready to show to the Totoras authorities.

**Architecture:**
- **Two Supabase projects in one org** ("Tonchi - Totoras", sa-east-1): `rumbo-desarrollo` (local development, CI, Vercel previews, fake data) and `rumbo-produccion` (real data, Google sign-in only). Every `pnpm db:*` script keeps refusing production. The **only** code path to production is `scripts/production.mjs`, which runs only inside the manual **Production database** GitHub workflow on `main`, with a token scoped to the production project. It applies migrations and runs read-only checks; it never seeds and never runs pgTAP.
- **Vercel Git integration:** one preview per PR (development project) and production from `main`. **Deployment Checks** hold each production deployment until the "Migrate production" job passes, so the app never goes live ahead of its schema. Running that workflow is the release approval.
- **Quality gates in GitHub Actions** (`ci.yml`, pull requests): lint, types, Vitest, migrations to development, pgTAP, read-only privilege checks, Supabase advisors (security and performance), Playwright on a phone and Lighthouse CI (mobile, simulated 4G) with fixed budgets.
- **Runtime:** functions in `gru1` (`vercel.ts`), a private daily Vercel Schedule that pings both Supabase projects with their publishable keys, and Web Analytics plus Speed Insights only on the production deployment.

**Tech Stack (versions verified on 2026-11-29):**
- From plans 1 and 2: next 16.4.6, react 19.3.0, typescript 6.0.3, supabase CLI 3.4.0 (devDependency), @supabase/supabase-js 2.119.2, @supabase/ssr 0.12.7, zod 4.6.7, vitest 5.1.2, @playwright/test 1.65.1, pg 8.23.1, pnpm 11.5.0, Node 22.
- New dependencies: `@vercel/analytics` 2.0.1, `@vercel/speed-insights` 2.1.0, `@vercel/schedules` 0.0.3.
- New devDependencies: `@vercel/config` 0.15.0 (types for `vercel.ts`), `@lhci/cli` 0.16.1 (needs Node ≥ 22.19).
- Vercel CLI 66.6.0, installed globally with the user's confirmation (not a project dependency).
- GitHub Actions, pinned by commit SHA (latest releases on 2026-11-29): `actions/checkout` v7.0.1 `3d3c42e5aac5ba805825da76410c181273ba90b1`, `actions/setup-node` v7.1.0 `949feb2413d6458794dcd2491c4babbbce0c15c1`, `pnpm/action-setup` v6.1.1 `73e46992e05b19abd31f2f3c20e0e7370d762115` (the tag object `9bbca1e…` dereferenced to its commit), `actions/upload-artifact` v7.0.2 `cf430e030ddbb5b0abf93d22962f4752f3646cd9`.
- Versions are pinned to releases at least 7 days old where one exists (`@vercel/config` 0.15.1 and `@vercel/speed-insights` 2.1.1 were 3 to 4 days old, so 0.15.0 and 2.1.0 are used).

**Spec:** `docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md` (sections 4, 11, 12, 13, 14 and 15).
**Previous plans:** `2026-11-29-plan-1-fundaciones.md` (notes "Agregado durante la ejecución" and "Cambio de rumbo") and `2026-11-29-plan-2-sitio-publico.md` (task 3 and "Notas de la ejecución"). Both are historical records with the old Spanish names: map them with `docs/glossary.md`.
**Contracts with plans 3 and 4:** `docs/superpowers/plans/contracts-plans-3-and-4.md` (OAuth callback `/auth/callback`, routes, `E2E_PASSWORD`).

## Global Constraints

Every task's requirements implicitly include this section.

- **Language:** code, configs, identifiers, comments, test names, scripts, environment variables, CI and commit messages in English (Conventional Commits). Only what the end user sees is in Spanish (rioplatense): UI copy, manifest fields, user-visible URLs (`/totoras/guardias`, `/ingresar`). Names follow `docs/glossary.md`.
- **Supabase only in the cloud:** never local Supabase, never Docker. Development is `rumbo-desarrollo` (ref `ejjgrdyhofrtdidqnjfp`, sa-east-1, session pooler `aws-1-sa-east-1.pooler.supabase.com`). Production is `rumbo-produccion` (sa-east-1). Production never gets seed data or pgTAP tests.
- **Production access:** only `scripts/production.mjs`, only from the **Production database** workflow on `main`, only with the production-scoped access token. No database password for production in GitHub, on Vercel or on the Mac. The SQL editor of the production dashboard is used, by the user, only for `supabase/production/*.sql`.
- **Secrets:** never print credentials. Values go from `.env.db` / `.env.local` to `gh` or `vercel` through pipes, never as command arguments or echoed text. Values the agent must not see (access tokens, OAuth client secrets) are entered by the user in their own terminal or dashboard. The Supabase secret key is never used in app code (spec 12).
- **Versions:** always `pnpm add -E`. TypeScript stays at `6.0.3` (typescript-eslint does not support TS 7). Every GitHub Action is pinned by full commit SHA with the version in a comment.
- **Browsers only in CI:** no `playwright install` and no Lighthouse runs on the Mac (no browsers on purpose, low disk). Local verification is `lint`, `typecheck`, Vitest, `pnpm build` and `curl`; E2E and Lighthouse are verified with `git push` + `gh pr checks --watch`.
- **Disk:** check `df -h /` before builds (keep 10 GB free). Delete `.vercel/output/` after any local `vercel build`.
- **Outward-facing actions** (creating the repo, projects, tokens, secrets, variables, installing the Vercel CLI, pushing, deploying, merging) are marked **(user)** or **(with confirmation)**. Never merge a PR without the user's approval.
- **Static CSP** (`script-src 'self' 'unsafe-inline'`, user decision of 2026-11-29, spec 12) stays. No nonces.
- Every new table: RLS + explicit GRANTs + pgTAP. SECURITY DEFINER functions: `set search_path = ''` and explicit GRANT EXECUTE. Anonymous reads of `drivers` list columns. Only fake data in development.

## Decisions of this plan

1. **The production path is a manual workflow.** GitHub only offers environments with required reviewers on public repositories (or Enterprise); private repos on GitHub Free get no environments at all, and GitHub Pro gets environment secrets and branch policies but still no reviewers (GitHub docs, checked on 2026-11-29). So `production.yml` is `workflow_dispatch`-only and refuses any ref other than `main`: dispatching it **is** the approval. Its secret is a Supabase access token scoped to the production project only (Database read-write, Advisors read, Connection Pooling read, Projects read), so CI needs no production database password. Task 6 shows the exact hardening if the repo becomes public or the account moves to GitHub Pro (open question 2).
2. **Vercel holds production until the database is migrated.** Deployment Checks (Settings → Build and Deployment) require the "Migrate production" GitHub check before the production domain is assigned. Migrations still follow expand/contract: each one must keep the currently deployed app working, because a rollback or Force Promote can bypass the hold.
3. **The build fails without the public Supabase variables** (plan 1 note): `next.config.ts` parses them inside `headers()`. `next typegen` loads the config with `PHASE_PRODUCTION_BUILD` but never calls `headers()` (checked in `next/dist/cli/next-typegen.js`), so `pnpm typecheck` still works without them. Bonus: the first production build on Vercel fails safely until the production variables exist (task 14 relies on it).
4. **Migrations to development run in CI on every pull request** (spec 14), in the same job as pgTAP, inside the repo-wide `supabase-dev` concurrency group. A migration already pushed to development is never edited: add a new one.
5. **Dependabot gets Dependabot secrets, development only.** Framework bumps (Next, React, Supabase) are exactly what pgTAP and E2E must catch, so skipping the database jobs would defeat the point. Dependabot secrets hold only the development database URL, ref, publishable key and `E2E_PASSWORD` (fake data); never an access token. Steps that need the token (migrations, advisors, privilege checks) are skipped for Dependabot, which never changes the schema. Version updates wait 7 days after a release (`cooldown`); security updates are not delayed.
6. **Lighthouse CI runs on the GitHub runner against `next start`**, not against Vercel previews: deterministic, no Deployment Protection bypass secret, no Vercel Toolbar. Mobile preset with simulated throttling (Lighthouse's default Slow 4G profile). Lighthouse cannot measure INP in a page load, so **Total Blocking Time ≤ 200 ms is the lab proxy** for INP (open question 9 covers field INP). First-load JS is `resource-summary:script:size` (transferred bytes, gzip from `next start`), with 150 KB read as 150 KiB = 153,600 bytes. Budgets start at the spec ceilings, are tightened once from the first measurement (task 11) and then stay fixed.
7. **Keep-alive is a private Vercel Schedule function** on a Next.js route handler (`src/app/api/keep-alive/route.ts` with `handleSchedule`, `experimentalTriggers: [{ type: 'schedule/v1beta' }]`, the pattern in the `@vercel/schedules` README). Daily at 09:00 `America/Argentina/Buenos_Aires` (Hobby jitter is always 15 minutes). It runs in production only (static schedules start inactive on previews) and pings **both** projects: the production one with the deployment's own variables and the development one with `KEEP_ALIVE_DEV_SUPABASE_URL` / `KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY` (publishable key, anonymous `select id from towns limit 1`, RLS applies). No secret key, no `CRON_SECRET`.
8. **Web Analytics and Speed Insights only when `VERCEL_ENV === 'production'`**: previews and CI do not spend the Hobby quotas (Web Analytics: 50,000 events per month; Speed Insights: 10,000 events per rolling 30 days, Real Experience Score only). Their scripts are served from `/_vercel/...`, so the static CSP already allows them.
9. **Performance advisors:** the five composite foreign keys get covering indexes (new migration plus a pgTAP test that keeps every future foreign key indexed). `multiple_permissive_policies` stays: separate public, owner and admin policies are the tested RLS matrix of spec 9.2, every predicate is already wrapped in `(select …)` (evaluated once per statement), and the tables hold hundreds of rows. Each table gets an allowlist entry with that reason, so a new table with overlapping policies still fails the gate. The allowlist key becomes `object` (`schema.name`, a function or a table) instead of `function`.
10. **Read-only privilege checks** (`supabase/checks/privileges.sql`) pin `reset_api_role_grants` in production: the same file runs against development (`pnpm db:verify`, in CI) and production (`supabase db query --read-only`, which the CLI enforces client-side). pgTAP test 08 keeps pinning it in development.
11. **Production reference data is a script, not a seed and not a migration:** `supabase/production/bootstrap.sql` (town Totoras and the services catalog, idempotent, no people) and `supabase/production/first-admin.sql` (refuses unless exactly one user exists), both run by the user in the production SQL editor. A Vitest test keeps the catalog identical to `supabase/seed.sql`. Destinations, base fares and drivers are loaded from the admin panel (plan 4).
12. **Node 22 everywhere.** New Vercel projects default to Node 26 and our `engines` allowed it. `engines.node` becomes `>=22.19 <23` (22.19 is the floor of `@lhci/cli`), so CI, the Mac and Vercel run the same major.
13. **`vercel.ts` with `@vercel/config` 0.15.0** (recommended by the Vercel skills and docs, typed `regions`, `functions.experimentalTriggers` and `schedules`), only a type import, no `vercel.json`. Hobby allows any **single** region: `regions: ['gru1']`.
14. **No `upgrade-insecure-requests`.** The E2E and Lighthouse runs serve production builds over `http://localhost`, where that directive would break same-origin requests; HSTS plus HTTPS-only `*.vercel.app` already cover it.
15. **Production domain:** this plan uses `https://rumbo.vercel.app` (open question 1). If Vercel assigns another one, replace it in tasks 13 to 15 and in the `PRODUCTION_URL` repository variable. No code hardcodes it.

## Before you start

```bash
cd /Users/tonchi/Desktop/Projects/transporte
df -h / | tail -1
git status --short
git switch main
git log --oneline -1
test -f src/lib/auth/session.ts && test -f e2e/support/session.ts && echo "plan 3 merged" || echo "PLAN 3 MISSING"
test -d src/app/admin && echo "plan 4 merged" || echo "PLAN 4 MISSING"
```

- At least 10 GB free, a clean tree, and `main` containing plans 2, 3 and 4. If a plan is missing, stop and ask the user: plan 5 deploys the whole MVP.
- If the GitHub remote already exists (plan 2's task 3 was executed), run `git pull --ff-only` on `main` first.

```bash
git switch -c plan-5/deployment-and-quality
git add docs/superpowers/plans/2026-11-29-plan-5-deployment-and-quality.md
git commit -m "docs: add plan 5 (deployment and quality)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- **Ask the user once** for permission to push to `plan-5/deployment-and-quality` and, later, `plan-5/final-pass`. Creating the repo, tokens, secrets, projects and deployments are confirmed separately in each task.
- Phases: tasks 1 to 13 land in PR 1 (this branch). Task 14 merges it and makes the first release. Task 15 is PR 2 (`plan-5/final-pass`), which also exercises the release flow end to end.

## File structure when this plan ends

New or modified files only:

```
.github/
  workflows/ci.yml                  (new or replaced: quality, database, e2e, lighthouse)
  workflows/production.yml          (new: "Production database", manual, main only)
  workflows/production-smoke.yml    (new: read-only E2E against the production site)
  dependabot.yml                    (new: npm + github-actions, cooldown, groups)
vercel.ts                           (new: gru1, private keep-alive function, daily schedule)
lighthouserc.json                   (new: mobile, simulated 4G, budgets)
next.config.ts                      (build fails without the public Supabase variables)
playwright.config.ts                (HTML report in CI, BASE_URL for the deployed site)
package.json, pnpm-lock.yaml        (dependencies, scripts, engines)
.env.db.example                     (SUPABASE_PROD_REF guidance)
CLAUDE.md                           (commands, release flow, production rules)
docs/launch-checklist.md            (new: before showing the app to the town authorities)
scripts/
  advisors.mjs                      (security + performance, shared report)
  verify-privileges.mjs             (new: pnpm db:verify, development)
  production.mjs                    (new: the only production entry point)
  lighthouse-summary.mjs            (new: per-page medians in the job summary)
  lib/supabase-cli.mjs              (new: runs the pinned CLI against one project)
  lib/advisors.mjs (+test)          (allowlist by object, validation, report)
  lib/checks.mjs (+test)            (new: read-only check rows)
  lib/prod-target.mjs (+test)       (new: production guard)
  lib/auth-settings.mjs (+test)     (new: Google only, no password, no anonymous)
  lib/lighthouse.mjs (+test)        (new: run summaries)
  lib/bootstrap.test.mjs            (new: production catalog = development seed catalog)
supabase/
  advisors-allowlist.json           (key `object`; performance entries)
  checks/privileges.sql             (new)
  production/bootstrap.sql          (new)
  production/first-admin.sql        (new)
  migrations/<timestamp>_index_composite_foreign_keys.sql (new)
  tests/11_foreign_key_indexes_test.sql (new)
src/
  app/robots.ts                     (new)
  app/layout.tsx                    (Analytics + Speed Insights on Vercel production)
  app/api/keep-alive/route.ts       (new: private schedule target)
  lib/keep-alive.ts (+test)         (new)
e2e/
  seo.spec.ts                       (new: robots.txt)
  observability.spec.ts             (new: analytics scripts only on production)
  smoke.spec.ts                     (HSTS, Permissions-Policy, Supabase origin in the CSP)
```

Secrets and variables (none of them in the repo):

| Where | Name | Value |
|---|---|---|
| GitHub Actions secret | `SUPABASE_DEV_REF`, `SUPABASE_DEV_DB_URL` | from `.env.db` |
| GitHub Actions secret | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | development, from `.env.local` |
| GitHub Actions secret | `E2E_PASSWORD` | plan 3's test user password |
| GitHub Actions secret | `SUPABASE_DEV_ACCESS_TOKEN` | Supabase token scoped to `rumbo-desarrollo` |
| GitHub Actions secret | `SUPABASE_PROD_ACCESS_TOKEN` | Supabase token scoped to `rumbo-produccion` |
| GitHub Actions variable | `SUPABASE_PROD_REF`, `SUPABASE_PROD_PUBLISHABLE_KEY`, `PRODUCTION_URL` | public values |
| Dependabot secret | `SUPABASE_DEV_REF`, `SUPABASE_DEV_DB_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `E2E_PASSWORD` | development only |
| Vercel Preview | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | development |
| Vercel Production | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | production |
| Vercel Production | `KEEP_ALIVE_DEV_SUPABASE_URL`, `KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY` | development (Config type) |

---

### Task 1: GitHub repository and the CI workflow

Plan 2's task 3 designed this workflow with Spanish names (`calidad`, `base-de-datos`, `SUPABASE_REF_DESARROLLO`). This task supersedes it and **works either way**: if plan 2's task 3 was executed, it replaces `ci.yml` and the old secrets; if not, it creates the repo, the secrets and the workflow. It also adds what spec 14 asks for: migrations to development on every pull request.

**Files:**
- Create or replace: `.github/workflows/ci.yml`
- Modify: `playwright.config.ts` (HTML report in CI)

**Interfaces:**
- Consumes: `pnpm db:push`, `pnpm db:test`, `pnpm db:advisors`, `pnpm db:seed` (all guarded by `readDevTarget`), plan 3's `E2E_PASSWORD`.
- Produces: the private repo `tonchiserra/rumbo`, the draft PR of this plan with the checks "Lint, types and unit tests", "Database (development)" and "E2E on a phone (Playwright)". The concurrency group `supabase-dev` that every job touching the development database joins. Every later task is verified with `git push` + `gh pr checks --watch`.

- [ ] **Step 1: Find out which case applies**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
gh repo view tonchiserra/rumbo --json name,visibility 2>/dev/null || echo "REPO MISSING"
git remote -v
test -f .github/workflows/ci.yml && echo "ci.yml EXISTS" || echo "ci.yml MISSING"
gh secret list 2>/dev/null
```

- Repo missing (plan 2's task 3 was never executed): do step 2.
- Repo present: skip step 2. If `ci.yml` exists, read it and list every step or environment variable that plans 3 and 4 added and that is not in step 6 below; carry them over when writing the file. Everything else in the old file is replaced.

- [ ] **Step 2 (with confirmation): Create the private repo and push `main`**

```bash
gh repo create rumbo --private --source . --remote origin
git push -u origin main
gh repo view tonchiserra/rumbo --json visibility --jq .visibility
```

Expected: `PRIVATE`.

- [ ] **Step 3 (with confirmation): Harden the repository's Actions settings**

The workflow token defaults to read-only and Actions cannot approve pull requests.

```bash
gh api -X PUT repos/tonchiserra/rumbo/actions/permissions/workflow \
  -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
gh api repos/tonchiserra/rumbo/actions/permissions/workflow
```

Expected: `{"default_workflow_permissions":"read","can_approve_pull_request_reviews":false}`.

- [ ] **Step 4 (user + with confirmation): Secrets**

1. **(user)** Supabase dashboard → Account → Access Tokens → generate a **scoped** token named `rumbo-ci-dev`, limited to the project `rumbo-desarrollo`, with: Advisors (Read), Database (Read), Connection Pooling (Read), Projects (Read). These are the permissions `pnpm exec supabase db push --help`, `db advisors --help` and `db query --help` list for `--remote` (`db push` with a password also needs pooling and projects read). In **your own terminal** (the agent must not see it):

```bash
gh secret set SUPABASE_DEV_ACCESS_TOKEN --repo tonchiserra/rumbo
```

2. **(with confirmation)** The rest come from the local files through a pipe, never printed. The old Spanish names from plan 2's task 3 are deleted if they exist.

```bash
cd /Users/tonchi/Desktop/Projects/transporte
for name in SUPABASE_REF_DESARROLLO SUPABASE_DB_URL_DESARROLLO; do
  gh secret delete "$name" 2>/dev/null && echo "deleted $name" || true
done
for name in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; do
  printf %s "$(grep "^${name}=" .env.local | cut -d= -f2-)" | gh secret set "$name"
done
for name in SUPABASE_DEV_REF SUPABASE_DEV_DB_URL; do
  printf %s "$(grep "^${name}=" .env.db | cut -d= -f2-)" | gh secret set "$name"
done
gh secret list
```

3. `E2E_PASSWORD` (plan 3's test users). If `gh secret list` does not show it and `.env.db` has the line, set it the same way; otherwise ask the user to run `gh secret set E2E_PASSWORD` in their own terminal with the value plan 3 uses:

```bash
grep -q '^E2E_PASSWORD=' .env.db && printf %s "$(grep '^E2E_PASSWORD=' .env.db | cut -d= -f2-)" | gh secret set E2E_PASSWORD
```

Expected: `gh secret list` shows `E2E_PASSWORD`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_DEV_ACCESS_TOKEN`, `SUPABASE_DEV_DB_URL` and `SUPABASE_DEV_REF` (names only), and none of the Spanish names.

- [ ] **Step 5: HTML report of Playwright in CI**

In `playwright.config.ts`, replace the `reporter` line:

```ts
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
```

- [ ] **Step 6: Write the workflow**

Create (or replace) `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

# One run per branch at a time. A newer push waits instead of cancelling a run that may be
# applying migrations to the development database.
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: false

jobs:
  quality:
    name: Lint, types and unit tests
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

  database:
    name: Database (development)
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    # pgTAP locks tables and the E2E job reloads the seed: jobs that touch the development
    # database never run at the same time, across every branch and workflow.
    concurrency:
      group: supabase-dev
      cancel-in-progress: false
    env:
      SUPABASE_DEV_REF: ${{ secrets.SUPABASE_DEV_REF }}
      SUPABASE_DEV_DB_URL: ${{ secrets.SUPABASE_DEV_DB_URL }}
      # The dev scripts refuse to run if the development values point to production.
      SUPABASE_PROD_REF: ${{ vars.SUPABASE_PROD_REF }}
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
      # Dependabot never changes migrations and only gets Dependabot secrets (no access token).
      - name: Apply migrations to development
        if: github.actor != 'dependabot[bot]'
        run: pnpm db:push --yes
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_DEV_ACCESS_TOKEN }}
      - name: pgTAP tests
        run: pnpm db:test
      - name: Supabase advisors
        if: github.actor != 'dependabot[bot]'
        run: pnpm db:advisors
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_DEV_ACCESS_TOKEN }}

  e2e:
    name: E2E on a phone (Playwright)
    if: github.event_name == 'pull_request'
    needs: [quality, database]
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    concurrency:
      group: supabase-dev
      cancel-in-progress: false
    env:
      NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }}
      SUPABASE_DEV_REF: ${{ secrets.SUPABASE_DEV_REF }}
      SUPABASE_DEV_DB_URL: ${{ secrets.SUPABASE_DEV_DB_URL }}
      SUPABASE_PROD_REF: ${{ vars.SUPABASE_PROD_REF }}
      E2E_PASSWORD: ${{ secrets.E2E_PASSWORD }}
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
      # The fake data uses relative dates (availability for 1 to 3 h, rides in the coming days).
      - name: Reload the fake data
        run: pnpm db:seed
      - name: Install Chromium
        run: pnpm exec playwright install --with-deps chromium
      - run: pnpm test:e2e
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
```

Notes for the implementer:
- `${{ }}` only appears in `env:`, `if:` and `with:`, never inside `run:`.
- With two PRs active at once, GitHub replaces the older **pending** job of the `supabase-dev` group (a running one is never cancelled). With one active PR this does not happen.

- [ ] **Step 7: Review the workflow**

Load `gha-security-review` and review `.github/workflows/ci.yml`. Expected: no findings. Triggers are `pull_request` and `push` to `main` (no `pull_request_target`), no event data is interpolated into `run:`, `persist-credentials: false`, read-only `GITHUB_TOKEN`, the only third-party action (`pnpm/action-setup`) is pinned by SHA, and the private repo has a single collaborator.

- [ ] **Step 8 (with confirmation): Commit, push and open the draft PR**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
git add .github/workflows/ci.yml playwright.config.ts
git commit -m "ci: run lint, types, unit, pgTAP and Playwright, and apply migrations to development

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -u origin plan-5/deployment-and-quality
gh pr create --draft --base main --title "Plan 5: deployment and quality" --body "$(cat <<'EOF'
Implements plan 5 (docs/superpowers/plans/2026-11-29-plan-5-deployment-and-quality.md): CI with migrations to development, production database workflow, Vercel (gru1), keep-alive schedule, Lighthouse CI budgets, Dependabot and observability.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
gh pr checks --watch
```

Expected: the three checks green. "Database (development)" prints `Remote database is up to date.` (or applies plans 3 and 4's pending migrations) and `0 file(s) with failures.`

If the database job fails to connect, check that `SUPABASE_DEV_DB_URL` uses the **session pooler** (runners have no IPv6). If `db push` complains about remote migration versions not found locally (a migration from another branch), repair the development history with `pnpm exec supabase migration repair --help` and ask the user before running it.

---

### Task 2: The build fails without the public Supabase variables

Plan 1 left a localhost fallback in `next.config.ts`: a build without `NEXT_PUBLIC_SUPABASE_URL` produced a CSP pointing to `http://127.0.0.1:54321`, which would block Supabase in the browser. Local Supabase no longer exists, so the fallback goes away.

**Files:**
- Modify: `next.config.ts`

**Interfaces:**
- Consumes: `parsePublicEnv(source: Record<string, string | undefined>): PublicEnv` (`src/lib/env.ts`, already tested; it throws `Invalid or missing environment variables: <names>`), `securityHeaders({ supabaseUrl, development })`.
- Produces: `next build` and `next dev` fail fast without both public variables. `next typegen` (`pnpm typecheck`) keeps working without them.

- [ ] **Step 1: Show that today's build succeeds without the variable (the bug)**

An empty value in the environment wins over `.env.local` (`@next/env` only fills variables that are undefined).

```bash
cd /Users/tonchi/Desktop/Projects/transporte
df -h / | tail -1
NEXT_PUBLIC_SUPABASE_URL= pnpm build 2>&1 | tail -5; echo "exit: ${pipestatus[1]}"
```

Expected: the build finishes (`exit: 0`) even though the URL is empty. That is the bug.

- [ ] **Step 2: Parse the variables in `headers()`**

Replace `next.config.ts` with:

```ts
import type { NextConfig } from 'next'
import { DEFAULT_TOWN } from './src/lib/config/app'
import { securityHeaders } from './src/lib/config/security'
import { parsePublicEnv } from './src/lib/env'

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
    // Temporary (307): once there are more towns, `/` becomes a town picker.
    return [{ source: '/', destination: `/${DEFAULT_TOWN}`, permanent: false }]
  },
  async headers() {
    // Fails `next build` and `next dev` when the Supabase variables are missing or invalid: a CSP
    // built without them would block Supabase in the browser. `next typegen` never calls headers().
    const { NEXT_PUBLIC_SUPABASE_URL } = parsePublicEnv(process.env)
    return [
      {
        source: '/:path*',
        headers: securityHeaders({
          supabaseUrl: NEXT_PUBLIC_SUPABASE_URL,
          development: process.env.NODE_ENV !== 'production',
        }),
      },
    ]
  },
}

export default nextConfig
```

- [ ] **Step 3: Verify the three cases**

```bash
NEXT_PUBLIC_SUPABASE_URL= pnpm build 2>&1 | grep -m1 "Invalid or missing environment variables"; echo "exit: ${pipestatus[1]}"
NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY= pnpm typecheck; echo "exit: $?"
pnpm build 2>&1 | tail -3; echo "exit: ${pipestatus[1]}"
```

Expected:
- First command: `Error: Invalid or missing environment variables: NEXT_PUBLIC_SUPABASE_URL` and a non-zero exit.
- `typecheck` without variables: exit 0 (this is the CI "quality" job).
- Normal build (with `.env.local`): exit 0.

- [ ] **Step 4: Commit and push**

```bash
pnpm lint && pnpm test
git add next.config.ts
git commit -m "fix(config): fail the build when the public Supabase variables are missing

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

---

### Task 3: robots.txt

Plan 2's Lighthouse run scored SEO 91 because `robots.txt` was missing.

**Files:**
- Create: `src/app/robots.ts`, `e2e/seo.spec.ts`

**Interfaces:**
- Produces: `GET /robots.txt` (Next metadata route, cached by default). `e2e/seo.spec.ts` also runs in the production smoke (task 12).

- [ ] **Step 1: Write the failing E2E test**

Create `e2e/seo.spec.ts`:

```ts
import { expect, test } from '@playwright/test'

test('robots.txt lets crawlers index the public site and keeps the private areas out', async ({ request }) => {
  const response = await request.get('/robots.txt')
  expect(response.ok()).toBe(true)
  expect(response.headers()['content-type']).toContain('text/plain')

  const body = await response.text()
  expect(body).toContain('User-Agent: *')
  expect(body).toContain('Allow: /')
  for (const path of ['/panel', '/admin', '/ingresar', '/registro', '/reclamar', '/auth', '/api']) {
    expect(body).toContain(`Disallow: ${path}`)
  }
})
```

- [ ] **Step 2: Confirm it fails locally with a production build**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm build >/dev/null && (pnpm start --port 3100 >/tmp/rumbo-start.log 2>&1 &) && sleep 5
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/robots.txt
```

Expected: `404`, or `200` with the "No encontramos esta página" HTML (there is no robots route yet, so the `[town]` segment answers; plan 2, decision 6). Either way there is no `User-Agent:` line. Stop the server:

```bash
pkill -f "next start --port 3100"
```

- [ ] **Step 3: Add the robots route**

Create `src/app/robots.ts`:

```ts
import type { MetadataRoute } from 'next'

/**
 * The public pages are indexable. Sign-in, the dashboards and the internal routes are not
 * (they are protected anyway). Vercel previews already send X-Robots-Tag: noindex.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/panel', '/admin', '/ingresar', '/registro', '/reclamar', '/auth', '/api'],
    },
  }
}
```

- [ ] **Step 4: Verify locally**

```bash
pnpm build >/dev/null && (pnpm start --port 3100 >/tmp/rumbo-start.log 2>&1 &) && sleep 5
curl -s http://localhost:3100/robots.txt
pkill -f "next start --port 3100"
```

Expected:

```
User-Agent: *
Allow: /
Disallow: /panel
Disallow: /admin
Disallow: /ingresar
Disallow: /registro
Disallow: /reclamar
Disallow: /auth
Disallow: /api
```

- [ ] **Step 5: Commit, push and let CI run the E2E**

```bash
pnpm lint && pnpm typecheck && pnpm test
git add src/app/robots.ts e2e/seo.spec.ts
git commit -m "feat(seo): add robots.txt for the public site

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

Expected: "E2E on a phone (Playwright)" green, including `seo.spec.ts`.

---

### Task 4: Composite foreign key indexes and the performance advisors

Plan 1 left the performance advisors pending. Measured on `rumbo-desarrollo` on 2026-11-29 (`supabase db advisors --type performance --level info`): 5 `unindexed_foreign_keys` (INFO: `availabilities_driver_fk`, `duty_shifts_driver_fk`, `fares_destination_fk`, `fares_driver_fk`, `shared_rides_driver_fk`, all composite `(…, town_id)` keys), 5 `unused_index` (INFO, expected with test traffic) and 24 `multiple_permissive_policies` (WARN) on 10 tables. This task indexes the foreign keys, allowlists the policy overlap with its reason (decision 9) and turns the advisors gate into security **and** performance.

**Files:**
- Create: `supabase/migrations/<timestamp>_index_composite_foreign_keys.sql` (via the CLI), `supabase/tests/11_foreign_key_indexes_test.sql`, `scripts/lib/supabase-cli.mjs`
- Modify: `scripts/lib/advisors.mjs`, `scripts/lib/advisors.test.mjs`, `scripts/advisors.mjs`, `supabase/advisors-allowlist.json`, `src/lib/supabase/database.types.ts` (regenerated, only if it changes)

**Interfaces:**
- Produces (used by tasks 5 and 6):
  - `supabaseJson(args: string[], { ref: string, env?: Record<string, string|undefined> }): unknown` and `supabaseRun(args: string[], { ref, env? }): void` in `scripts/lib/supabase-cli.mjs` (always `--agent no` and `--remote=<ref>`; `supabaseJson` adds `-o json`).
  - `unexpectedFindings(results, allowlist)` with allowlist entries `{ lint: string, object: string, reason: string }` (`object` = `schema.name`).
  - `validateAllowlist(entries): entries` (throws on a missing field, an empty reason or a duplicate), `readAllowlist(): entries`, `advisorFindings(output): finding[]`, `reportAdvisors(output, allowlist, log = console): boolean`.

- [ ] **Step 1: Write the failing pgTAP test**

Create `supabase/tests/11_foreign_key_indexes_test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

-- Postgres does not index foreign keys. Without an index whose leading columns are exactly the
-- key's columns, deleting a driver or a destination scans the child table (composite keys
-- (driver_id, town_id) included). This keeps every current and future foreign key covered.
select is(
  (select coalesce(array_agg(c.conname::text order by c.conname), '{}')
     from pg_constraint c
    where c.contype = 'f'
      and c.connamespace = 'public'::regnamespace
      and not exists (
        select 1
          from pg_index i
         where i.indrelid = c.conrelid
           and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] @> c.conkey
           and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] <@ c.conkey
      )),
  '{}'::text[],
  'every foreign key in public has an index that starts with its columns'
);

select * from finish();
rollback;
```

- [ ] **Step 2: Run it and see it fail**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm db:test 11
```

Expected: `✗ 11_foreign_key_indexes_test.sql: 0/1`, with a diagnostic listing `availabilities_driver_fk`, `duty_shifts_driver_fk`, `fares_destination_fk`, `fares_driver_fk` and `shared_rides_driver_fk` (plus any foreign key plans 3 and 4 added without an index: index those in the same migration).

- [ ] **Step 3: Create the migration**

```bash
pnpm exec supabase migration new index_composite_foreign_keys
```

Expected: `Created new migration at supabase/migrations/<timestamp>_index_composite_foreign_keys.sql`. Write into that file:

```sql
-- =====================================================================
-- Rumbo · Indexes for the composite foreign keys
-- duty_shifts, fares, shared_rides and availabilities reference
-- drivers (id, town_id), and fares also references destinations
-- (id, town_id). Postgres does not index foreign keys, so deleting a
-- driver or a destination scanned the child table. Found by the
-- performance advisor (unindexed_foreign_keys); pinned by pgTAP test 09.
-- The single-column driver indexes of fares and shared_rides have the
-- same leading column as the new ones, so they are dropped.
-- Plain CREATE INDEX: the tables are small and the lock is brief.
-- =====================================================================

create index availabilities_driver_town_idx on public.availabilities (driver_id, town_id);
create index duty_shifts_driver_town_idx on public.duty_shifts (driver_id, town_id);
create index fares_destination_town_idx on public.fares (destination_id, town_id);
create index fares_driver_town_idx on public.fares (driver_id, town_id);
create index shared_rides_driver_town_idx on public.shared_rides (driver_id, town_id);

drop index public.fares_driver_idx;
drop index public.shared_rides_driver_idx;
```

- [ ] **Step 4: Apply it to development and rerun pgTAP**

```bash
pnpm db:push --dry-run
pnpm db:push --yes
pnpm db:test
```

Expected:
- The dry run lists only `<timestamp>_index_composite_foreign_keys.sql`.
- `Finished supabase db push.`
- `✓ 11_foreign_key_indexes_test.sql: 1/1` and `… tests passed, 0 file(s) with failures.` (125 before this plan plus 1, plus whatever plans 3 and 4 added).

- [ ] **Step 5: Write the failing tests for the allowlist by object**

Replace `scripts/lib/advisors.test.mjs`:

```js
import { describe, expect, it } from 'vitest'
import { advisorFindings, reportAdvisors, unexpectedFindings, validateAllowlist } from './advisors.mjs'

const finding = (name, level, schema, object) => ({
  name,
  level,
  metadata: { schema, name: object },
  detail: `${schema}.${object}`,
})

const ALLOWLIST = [
  { lint: 'anon_security_definer_function_executable', object: 'public.public_duty_shifts', reason: 'public endpoint' },
  { lint: 'multiple_permissive_policies', object: 'public.drivers', reason: 'tested RLS matrix' },
]

const silentLog = () => {
  const lines = []
  return { lines, log: (message) => lines.push(message), error: (message) => lines.push(message) }
}

describe('unexpectedFindings', () => {
  it('drops findings that are in the allowlist', () => {
    const results = [finding('anon_security_definer_function_executable', 'WARN', 'public', 'public_duty_shifts')]
    expect(unexpectedFindings(results, ALLOWLIST)).toEqual([])
  })

  it('drops a table-level finding allowlisted by object', () => {
    const results = [finding('multiple_permissive_policies', 'WARN', 'public', 'drivers')]
    expect(unexpectedFindings(results, ALLOWLIST)).toEqual([])
  })

  it('keeps the same lint on an object that is not allowlisted', () => {
    const results = [
      finding('anon_security_definer_function_executable', 'WARN', 'public', 'claim_invitation'),
      finding('multiple_permissive_policies', 'WARN', 'public', 'fares'),
    ]
    expect(unexpectedFindings(results, ALLOWLIST)).toHaveLength(2)
  })

  it('keeps errors even when the lint and object are allowlisted', () => {
    const results = [finding('anon_security_definer_function_executable', 'ERROR', 'public', 'public_duty_shifts')]
    expect(unexpectedFindings(results, ALLOWLIST)).toHaveLength(1)
  })

  it('ignores INFO findings', () => {
    const results = [finding('unindexed_foreign_keys', 'INFO', 'public', 'fares')]
    expect(unexpectedFindings(results, ALLOWLIST)).toEqual([])
  })

  it('accepts a missing or empty results list', () => {
    expect(unexpectedFindings(undefined, ALLOWLIST)).toEqual([])
    expect(unexpectedFindings([], [])).toEqual([])
  })
})

describe('validateAllowlist', () => {
  it('returns a valid allowlist as is', () => {
    expect(validateAllowlist(ALLOWLIST)).toBe(ALLOWLIST)
  })

  it('rejects an entry without a reason', () => {
    expect(() => validateAllowlist([{ lint: 'x', object: 'public.y', reason: ' ' }])).toThrow(/reason/)
  })

  it('rejects the old "function" key', () => {
    expect(() => validateAllowlist([{ lint: 'x', function: 'public.y', reason: 'why' }])).toThrow(/object/)
  })

  it('rejects duplicates', () => {
    expect(() => validateAllowlist([ALLOWLIST[0], ALLOWLIST[0]])).toThrow(/duplicate/)
  })
})

describe('advisorFindings', () => {
  it('accepts the plain array and the { results } wrapper', () => {
    const list = [finding('x', 'INFO', 'public', 'y')]
    expect(advisorFindings(list)).toBe(list)
    expect(advisorFindings({ results: list })).toBe(list)
    expect(advisorFindings({})).toEqual([])
  })
})

describe('reportAdvisors', () => {
  it('returns true and counts by level when nothing blocks', () => {
    const log = silentLog()
    const ok = reportAdvisors([finding('multiple_permissive_policies', 'WARN', 'public', 'drivers')], ALLOWLIST, log)
    expect(ok).toBe(true)
    expect(log.lines[0]).toBe('Advisors: {"WARN":1} (1 accepted or informational).')
  })

  it('returns false and lists each blocking finding', () => {
    const log = silentLog()
    const ok = reportAdvisors([finding('rls_disabled_in_public', 'ERROR', 'public', 'towns')], ALLOWLIST, log)
    expect(ok).toBe(false)
    expect(log.lines).toContain('✗ [ERROR] rls_disabled_in_public: public.towns')
  })
})
```

```bash
pnpm test scripts/lib/advisors.test.mjs
```

Expected: FAIL (`validateAllowlist`, `advisorFindings` and `reportAdvisors` are not exported; the table-level test fails on the `function` key).

- [ ] **Step 6: Implement the library**

Replace `scripts/lib/advisors.mjs`:

```js
// Filters Supabase advisor findings against an explicit, reviewed allowlist.
import { readFileSync } from 'node:fs'

const BLOCKING_LEVELS = new Set(['WARN', 'ERROR'])
const ALLOWLIST_FILE = new URL('../../supabase/advisors-allowlist.json', import.meta.url)

/**
 * WARN/ERROR findings that are not accepted. An allowlist entry only covers WARN findings of one
 * lint on one object (`schema.name`, a function or a table): an ERROR always blocks.
 * @param {{ name: string, level: string, metadata?: { schema?: string, name?: string } }[] | undefined} results
 * @param {{ lint: string, object: string, reason: string }[]} allowlist
 */
export function unexpectedFindings(results, allowlist) {
  const accepted = new Set(allowlist.map((entry) => `${entry.lint}|${entry.object}`))
  return (results ?? []).filter((finding) => {
    if (!BLOCKING_LEVELS.has(finding.level)) return false
    if (finding.level === 'ERROR') return true
    const target = `${finding.metadata?.schema}.${finding.metadata?.name}`
    return !accepted.has(`${finding.name}|${target}`)
  })
}

/**
 * Every entry needs a lint, an object and a real reason. Returns the same list.
 * @param {unknown[]} entries
 */
export function validateAllowlist(entries) {
  const seen = new Set()
  for (const entry of entries) {
    for (const field of ['lint', 'object', 'reason']) {
      if (typeof entry?.[field] !== 'string' || entry[field].trim() === '') {
        throw new Error(`Allowlist entry ${JSON.stringify(entry)} needs a non-empty "${field}"`)
      }
    }
    const key = `${entry.lint}|${entry.object}`
    if (seen.has(key)) throw new Error(`Allowlist has a duplicate entry: ${key}`)
    seen.add(key)
  }
  return entries
}

export function readAllowlist() {
  return validateAllowlist(JSON.parse(readFileSync(ALLOWLIST_FILE, 'utf8')))
}

/** `-o json --agent no` prints a plain array; agent mode wraps it as { results: [...] }. */
export function advisorFindings(output) {
  return Array.isArray(output) ? output : (output?.results ?? [])
}

/**
 * Prints the summary and the blocking findings. Returns true when nothing blocks.
 * @param {unknown} output JSON printed by `supabase db advisors`
 * @param {{ lint: string, object: string, reason: string }[]} allowlist
 * @param {{ log: (message: string) => void, error: (message: string) => void }} log
 */
export function reportAdvisors(output, allowlist, log = console) {
  const findings = advisorFindings(output)
  const blocking = unexpectedFindings(findings, allowlist)
  const counts = findings.reduce((acc, f) => ({ ...acc, [f.level]: (acc[f.level] ?? 0) + 1 }), {})
  log.log(`Advisors: ${JSON.stringify(counts)} (${findings.length - blocking.length} accepted or informational).`)
  for (const finding of blocking) log.error(`✗ [${finding.level}] ${finding.name}: ${finding.detail}`)
  if (blocking.length === 0) log.log('No unexpected WARN or ERROR findings.')
  return blocking.length === 0
}
```

Create `scripts/lib/supabase-cli.mjs`:

```js
// Runs the pinned Supabase CLI (devDependency) against ONE hosted project. The caller picks the
// project: dev scripts pass readDevTarget().ref; scripts/production.mjs passes readProdTarget().ref.
import { spawnSync } from 'node:child_process'

/** @param {string[]} args @param {string} ref */
function cliArgs(args, ref) {
  return ['exec', 'supabase', ...args, '--agent', 'no', `--remote=${ref}`]
}

/**
 * Runs a command with `-o json` and returns the parsed standard output.
 * @param {string[]} args without --remote, -o or --agent
 * @param {{ ref: string, env?: Record<string, string | undefined> }} target
 * @returns {unknown}
 */
export function supabaseJson(args, { ref, env = process.env }) {
  const result = spawnSync('pnpm', cliArgs([...args, '-o', 'json'], ref), {
    env,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  })
  if (result.status !== 0) {
    throw new Error(`supabase ${args.join(' ')} failed (exit ${result.status ?? 'none'}):\n${result.stderr || result.stdout}`)
  }
  return JSON.parse(result.stdout.trim())
}

/**
 * Runs a command and streams its output (for commands whose text output is the point, like db push).
 * @param {string[]} args without --remote or --agent
 * @param {{ ref: string, env?: Record<string, string | undefined> }} target
 */
export function supabaseRun(args, { ref, env = process.env }) {
  const result = spawnSync('pnpm', cliArgs(args, ref), { env, stdio: 'inherit' })
  if (result.status !== 0) throw new Error(`supabase ${args.join(' ')} failed (exit ${result.status ?? 'none'})`)
}
```

Replace `scripts/advisors.mjs`:

```js
// Runs the Supabase advisors (security and performance) against the cloud DEVELOPMENT project and
// fails on any WARN/ERROR finding that is not in supabase/advisors-allowlist.json (each entry has a
// reason). The production workflow runs the same check against production (scripts/production.mjs).
import { readAllowlist, reportAdvisors } from './lib/advisors.mjs'
import { readDevTarget } from './lib/dev-target.mjs'
import { supabaseJson } from './lib/supabase-cli.mjs'

const { ref } = readDevTarget(process.env)
const output = supabaseJson(['db', 'advisors', '--type', 'all', '--level', 'info'], { ref })
process.exit(reportAdvisors(output, readAllowlist()) ? 0 : 1)
```

- [ ] **Step 7: Rewrite the allowlist with the `object` key and the policy entries**

Replace `supabase/advisors-allowlist.json`:

```json
[
  {
    "lint": "anon_security_definer_function_executable",
    "object": "public.public_duty_shifts",
    "reason": "Intentional public endpoint (spec 8.5): the duty calendar shows the on-call driver's name and phone even when the profile is hidden. Read-only, range capped at 62 days, excludes suspended drivers."
  },
  {
    "lint": "authenticated_security_definer_function_executable",
    "object": "public.public_duty_shifts",
    "reason": "Same public endpoint, called by signed-in users."
  },
  {
    "lint": "anon_security_definer_function_executable",
    "object": "public.preview_invitation",
    "reason": "Intentional (spec 9.3): the claim page shows '¿Sos {nombre}?' before signing in. Only returns name, photo and town for a valid, unused, unexpired token hash."
  },
  {
    "lint": "authenticated_security_definer_function_executable",
    "object": "public.preview_invitation",
    "reason": "Same preview, called by signed-in users."
  },
  {
    "lint": "authenticated_security_definer_function_executable",
    "object": "public.claim_invitation",
    "reason": "Intentional (spec 9.3): a signed-in user claims a driver profile. Checks auth.uid(), rate-limits failed attempts and records every attempt; anon cannot execute it."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.availabilities",
    "reason": "Separate public-read, own-row and admin policies are the RLS matrix of spec 9.2, tested in 02_rls_test. Predicates use (select ...) and run once per statement; the table holds one row per driver."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.destinations",
    "reason": "Public read plus admin management (spec 9.2), tested in 02_rls_test. A few rows per town."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.driver_services",
    "reason": "Public read of visible drivers, own rows and admin (spec 9.2), tested in 02_rls_test. Predicates use (select ...); a few rows per driver."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.drivers",
    "reason": "Public read of active visible drivers, own row and admin (spec 9.2), tested in 02_rls_test. Predicates use (select ...); tens of rows per town."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.duty_shifts",
    "reason": "Public read plus admin management (spec 9.2), tested in 02_rls_test. About 62 rows per town and month."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.fares",
    "reason": "Public read of base and visible fares, own rows and admin (spec 9.2), tested in 02_rls_test. Predicates use (select ...); hundreds of rows at most."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.profiles",
    "reason": "Users read their own profile, the admin reads all (spec 9.2), tested in 02_rls_test. One row per user."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.services",
    "reason": "Public read plus admin management (spec 9.2). Seven catalog rows."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.shared_rides",
    "reason": "Public read of future published rides, own rows and admin (spec 9.2), tested in 02_rls_test. Predicates use (select ...); tens of rows."
  },
  {
    "lint": "multiple_permissive_policies",
    "object": "public.towns",
    "reason": "Public read plus admin management (spec 9.2). One row per town."
  }
]
```

If plans 3 or 4 added entries to the old file, keep them, renaming `function` to `object`.

- [ ] **Step 8: Run the tests and the gate**

```bash
pnpm test
pnpm db:advisors
```

Expected:
- Vitest green.
- `Advisors: {...}` with no `unindexed_foreign_keys` left, every WARN accepted, and `No unexpected WARN or ERROR findings.` (exit 0). If a WARN on a table that is not listed shows up, stop: it is new and needs a decision, not a blind allowlist entry.

- [ ] **Step 9: Types**

```bash
pnpm db:types
git diff --stat src/lib/supabase/database.types.ts
```

Expected: no change (indexes do not appear in the types). Commit the file only if it changed.

- [ ] **Step 10: Commit and push**

```bash
pnpm lint && pnpm typecheck
git add supabase/migrations/*_index_composite_foreign_keys.sql supabase/tests/11_foreign_key_indexes_test.sql \
  supabase/advisors-allowlist.json scripts/advisors.mjs scripts/lib/advisors.mjs scripts/lib/advisors.test.mjs \
  scripts/lib/supabase-cli.mjs
git commit -m "perf(db): index the composite foreign keys and gate on the performance advisors

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

Expected: "Database (development)" green; its advisors step prints the same summary as step 8.

---

### Task 5: Read-only privilege checks

`reset_api_role_grants` fixes the hosted defaults (full DML and EXECUTE for `anon` and `authenticated`) and must hold on production too. pgTAP test 08 pins it in development, but pgTAP never runs on production (it creates probe tables and empties data). This task writes the same guarantees as a **read-only** query that both projects can run. Verified against `rumbo-desarrollo` on 2026-11-29: all ten checks pass.

**Files:**
- Create: `supabase/checks/privileges.sql`, `scripts/lib/checks.mjs`, `scripts/lib/checks.test.mjs`, `scripts/verify-privileges.mjs`
- Modify: `package.json` (`db:verify`), `.github/workflows/ci.yml` (one step), `CLAUDE.md`

**Interfaces:**
- Consumes: `supabaseJson` (task 4), `readDevTarget`.
- Produces (task 6 uses them): `PRIVILEGE_CHECKS_FILE: string` (absolute path), `readChecks(output: unknown): { name: string, ok: boolean }[]`, `printChecks(checks, log = console): boolean` in `scripts/lib/checks.mjs`. `pnpm db:verify` (development).

- [ ] **Step 1: Write the checks**

Create `supabase/checks/privileges.sql`:

```sql
-- =====================================================================
-- Rumbo · Read-only privilege checks. One row per check: (name, ok).
-- Run against development (pnpm db:verify) and production (the
-- "Production database" workflow), always with `db query --read-only`.
-- Keep in sync with supabase/tests/06_privileges_test.sql and
-- 08_api_role_grants_test.sql. When a migration adds an RPC endpoint,
-- update the two function lists below in the same change.
-- =====================================================================
select 'the reset_api_role_grants migration is applied' as name,
       exists (
         select 1 from supabase_migrations.schema_migrations where version = '20261129181201'
       ) as ok
union all
select 'every table in public has RLS enabled',
       not exists (
         select 1
           from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
       )
union all
select 'anon cannot write to any table in public',
       not exists (
         select 1
           from information_schema.role_table_grants
          where table_schema = 'public'
            and grantee = 'anon'
            and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
       )
union all
select 'no API role has TRUNCATE, REFERENCES, TRIGGER or MAINTAIN in public',
       not exists (
         select 1
           from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
          cross join (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
          where n.nspname = 'public'
            and c.relkind = 'r'
            and (has_table_privilege(r.role_name, c.oid, 'TRUNCATE')
              or has_table_privilege(r.role_name, c.oid, 'REFERENCES')
              or has_table_privilege(r.role_name, c.oid, 'TRIGGER')
              or has_table_privilege(r.role_name, c.oid, 'MAINTAIN'))
       )
union all
select 'anon cannot read drivers.user_id, source or consented_at',
       not has_column_privilege('anon', 'public.drivers', 'user_id', 'SELECT')
       and not has_column_privilege('anon', 'public.drivers', 'source', 'SELECT')
       and not has_column_privilege('anon', 'public.drivers', 'consented_at', 'SELECT')
union all
select 'anon cannot read profiles, invitations or claim attempts',
       not has_table_privilege('anon', 'public.profiles', 'SELECT')
       and not has_table_privilege('anon', 'public.invitations', 'SELECT')
       and not has_table_privilege('anon', 'public.claim_attempts', 'SELECT')
union all
select 'authenticated cannot update profiles or read claim attempts',
       not has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
       and not has_table_privilege('authenticated', 'public.claim_attempts', 'SELECT')
union all
select 'anon executes only public_duty_shifts and preview_invitation',
       (select coalesce(array_agg(p.oid::regprocedure::text order by p.oid::regprocedure::text), '{}')
          from pg_proc p
          join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and has_function_privilege('anon', p.oid, 'EXECUTE'))
       = array['preview_invitation(text)', 'public_duty_shifts(text,date,date)']
union all
select 'authenticated executes only the four RPC endpoints',
       (select coalesce(array_agg(p.oid::regprocedure::text order by p.oid::regprocedure::text), '{}')
          from pg_proc p
          join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and has_function_privilege('authenticated', p.oid, 'EXECUTE'))
       = array['claim_invitation(text)', 'create_invitation(uuid)', 'preview_invitation(text)', 'public_duty_shifts(text,date,date)']
union all
select 'new tables and functions in public give anon and authenticated nothing',
       not exists (
         select 1
           from pg_default_acl d
           join pg_namespace n on n.oid = d.defaclnamespace
          cross join lateral aclexplode(d.defaclacl) a
          where n.nspname = 'public'
            and d.defaclrole = 'postgres'::regrole
            and a.grantee in ('anon'::regrole, 'authenticated'::regrole)
       );
```

If plans 3 or 4 added RPC functions to `public`, add them to the matching list (sorted) and say so in the commit message.

- [ ] **Step 2: Write the failing unit tests**

Create `scripts/lib/checks.test.mjs`:

```js
import { describe, expect, it } from 'vitest'
import { printChecks, readChecks } from './checks.mjs'

const silentLog = () => {
  const lines = []
  return { lines, log: (message) => lines.push(message), error: (message) => lines.push(message) }
}

describe('readChecks', () => {
  it('reads the rows printed by db query -o json', () => {
    const output = [
      { name: 'anon cannot write', ok: true },
      { name: 'rls enabled', ok: false },
    ]
    expect(readChecks(output)).toEqual(output)
  })

  it('fails on an empty or non-array output', () => {
    expect(() => readChecks([])).toThrow(/no rows/)
    expect(() => readChecks({ rows: [] })).toThrow(/no rows/)
  })

  it('fails on a row without a name or a boolean ok', () => {
    expect(() => readChecks([{ name: 'x', ok: 'true' }])).toThrow(/Unexpected check row/)
    expect(() => readChecks([{ ok: true }])).toThrow(/Unexpected check row/)
  })
})

describe('printChecks', () => {
  it('prints every check and returns true when all pass', () => {
    const log = silentLog()
    expect(printChecks([{ name: 'a', ok: true }, { name: 'b', ok: true }], log)).toBe(true)
    expect(log.lines).toEqual(['✓ a', '✓ b', '\n2/2 checks passed.'])
  })

  it('returns false when one fails', () => {
    const log = silentLog()
    expect(printChecks([{ name: 'a', ok: true }, { name: 'b', ok: false }], log)).toBe(false)
    expect(log.lines).toContain('✗ b')
    expect(log.lines.at(-1)).toBe('\n1/2 checks passed.')
  })
})
```

```bash
pnpm test scripts/lib/checks.test.mjs
```

Expected: FAIL (`./checks.mjs` does not exist).

- [ ] **Step 3: Implement the library and the dev script**

Create `scripts/lib/checks.mjs`:

```js
// Read-only checks (supabase/checks/*.sql): each row is { name, ok }.
import { fileURLToPath } from 'node:url'

/** Shared by development (pnpm db:verify) and production (scripts/production.mjs verify). */
export const PRIVILEGE_CHECKS_FILE = fileURLToPath(new URL('../../supabase/checks/privileges.sql', import.meta.url))

/**
 * @param {unknown} output JSON printed by `supabase db query -o json --agent no`
 * @returns {{ name: string, ok: boolean }[]}
 */
export function readChecks(output) {
  if (!Array.isArray(output) || output.length === 0) {
    throw new Error('The checks returned no rows: expected a JSON array of { name, ok }')
  }
  return output.map((row) => {
    if (typeof row?.name !== 'string' || typeof row?.ok !== 'boolean') {
      throw new Error(`Unexpected check row: ${JSON.stringify(row)}`)
    }
    return { name: row.name, ok: row.ok }
  })
}

/**
 * Prints one line per check. Returns true when every check passed.
 * @param {{ name: string, ok: boolean }[]} checks
 * @param {{ log: (message: string) => void, error: (message: string) => void }} log
 */
export function printChecks(checks, log = console) {
  for (const check of checks) {
    if (check.ok) log.log(`✓ ${check.name}`)
    else log.error(`✗ ${check.name}`)
  }
  const passed = checks.filter((check) => check.ok).length
  log.log(`\n${passed}/${checks.length} checks passed.`)
  return passed === checks.length
}
```

Create `scripts/verify-privileges.mjs`:

```js
// Runs the read-only privilege checks (supabase/checks/privileges.sql) against the cloud
// DEVELOPMENT project. The production workflow runs the same file against production.
import { PRIVILEGE_CHECKS_FILE, printChecks, readChecks } from './lib/checks.mjs'
import { readDevTarget } from './lib/dev-target.mjs'
import { supabaseJson } from './lib/supabase-cli.mjs'

const { ref } = readDevTarget(process.env)
const output = supabaseJson(['db', 'query', '--read-only', '-f', PRIVILEGE_CHECKS_FILE], { ref })
process.exit(printChecks(readChecks(output)) ? 0 : 1)
```

In `package.json`, add this line right after `"db:advisors"` (edit the file directly: `pnpm pkg set` does not accept `:` in script names):

```json
    "db:verify": "node --env-file-if-exists=.env.db scripts/verify-privileges.mjs",
```

- [ ] **Step 4: Run it against development**

```bash
pnpm test scripts/lib/checks.test.mjs
pnpm db:verify
```

Expected: tests green, ten `✓` lines and `10/10 checks passed.` (exit 0).

- [ ] **Step 5: Add it to CI**

In `.github/workflows/ci.yml`, job `database`, insert this step between "pgTAP tests" and "Supabase advisors":

```yaml
      - name: Read-only privilege checks
        if: github.actor != 'dependabot[bot]'
        run: pnpm db:verify
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_DEV_ACCESS_TOKEN }}
```

- [ ] **Step 6: Document the command**

In `CLAUDE.md`, under "Commands" → database bullets, after the `pnpm db:advisors` line, add:

```markdown
  - `pnpm db:verify`: read-only privilege checks (`supabase/checks/privileges.sql`). The production workflow runs the same file against production.
```

And change the `pnpm db:advisors` line to:

```markdown
  - `pnpm db:advisors`: security and performance advisors; fails on any WARN/ERROR not listed, with a reason, in `supabase/advisors-allowlist.json` (key `object`: a function or a table).
```

- [ ] **Step 7: Commit and push**

```bash
pnpm lint && pnpm typecheck && pnpm test
git add supabase/checks/privileges.sql scripts/lib/checks.mjs scripts/lib/checks.test.mjs scripts/verify-privileges.mjs \
  package.json .github/workflows/ci.yml CLAUDE.md
git commit -m "test(db): add read-only privilege checks shared by development and production

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

Expected: the database job shows the new step with `10/10 checks passed.`

---

### Task 6: The production database workflow

Every `pnpm db:*` script refuses production on purpose. This task adds the **only** production path: `scripts/production.mjs`, guarded by `readProdTarget`, run by the manual "Production database" workflow on `main`. It applies migrations with a project-scoped token (no password), then runs the read-only privilege checks, the Auth settings check (Google only, no password sign-in, no anonymous sign-ins) and the advisors. It never seeds and never runs pgTAP.

**Files:**
- Create: `scripts/lib/prod-target.mjs`, `scripts/lib/prod-target.test.mjs`, `scripts/lib/auth-settings.mjs`, `scripts/lib/auth-settings.test.mjs`, `scripts/production.mjs`, `.github/workflows/production.yml`
- Modify: `.env.db.example`, `CLAUDE.md`

**Interfaces:**
- Consumes: `supabaseJson`, `supabaseRun`, `readAllowlist`, `reportAdvisors` (task 4); `PRIVILEGE_CHECKS_FILE`, `readChecks`, `printChecks` (task 5).
- Produces:
  - `readProdTarget(env): { ref: string }` (throws outside the workflow, off `main`, with a bad ref, the development ref, no token or a database password).
  - `authSettingsProblems(settings: unknown): string[]`.
  - `node scripts/production.mjs migrate [--dry-run] | verify | verify-auth | advisors`.
  - The GitHub check **"Migrate production"** (job name), required by Vercel Deployment Checks in task 14. Repository secret `SUPABASE_PROD_ACCESS_TOKEN` and variables `SUPABASE_PROD_REF`, `SUPABASE_PROD_PUBLISHABLE_KEY` (set in task 13).

- [ ] **Step 1: Write the failing guard tests**

Create `scripts/lib/prod-target.test.mjs`:

```js
import { describe, expect, it } from 'vitest'
import { readProdTarget } from './prod-target.mjs'

const PROD = 'zyxwvutsrqponmlkjihg'
const BASE = {
  GITHUB_ACTIONS: 'true',
  GITHUB_WORKFLOW: 'Production database',
  GITHUB_REF: 'refs/heads/main',
  SUPABASE_PROD_REF: PROD,
  SUPABASE_DEV_REF: 'abcdefghijklmnopqrst',
  SUPABASE_ACCESS_TOKEN: 'sbp_scoped_token_value',
}

describe('readProdTarget', () => {
  it('accepts the production workflow on main', () => {
    expect(readProdTarget(BASE)).toEqual({ ref: PROD })
  })

  it('refuses to run outside GitHub Actions', () => {
    expect(() => readProdTarget({ ...BASE, GITHUB_ACTIONS: undefined })).toThrow(/Production database/)
  })

  it('refuses any other workflow', () => {
    expect(() => readProdTarget({ ...BASE, GITHUB_WORKFLOW: 'CI' })).toThrow(/Production database/)
  })

  it('refuses any ref other than main', () => {
    expect(() => readProdTarget({ ...BASE, GITHUB_REF: 'refs/heads/feature' })).toThrow(/main/)
    expect(() => readProdTarget({ ...BASE, GITHUB_REF: 'refs/pull/3/merge' })).toThrow(/main/)
  })

  it('needs a valid production ref that is not the development one', () => {
    expect(() => readProdTarget({ ...BASE, SUPABASE_PROD_REF: '' })).toThrow(/SUPABASE_PROD_REF/)
    expect(() => readProdTarget({ ...BASE, SUPABASE_PROD_REF: 'short' })).toThrow(/SUPABASE_PROD_REF/)
    expect(() => readProdTarget({ ...BASE, SUPABASE_DEV_REF: PROD })).toThrow(/development/)
  })

  it('needs the scoped access token', () => {
    expect(() => readProdTarget({ ...BASE, SUPABASE_ACCESS_TOKEN: '' })).toThrow(/SUPABASE_ACCESS_TOKEN/)
  })

  it('refuses a database password (the token permissions must apply)', () => {
    expect(() => readProdTarget({ ...BASE, SUPABASE_DB_PASSWORD: 'x' })).toThrow(/password/)
  })
})
```

Create `scripts/lib/auth-settings.test.mjs` (the fixture is the real `GET /auth/v1/settings` response of `rumbo-desarrollo` on 2026-11-29, trimmed):

```js
import { describe, expect, it } from 'vitest'
import { authSettingsProblems } from './auth-settings.mjs'

const DEVELOPMENT = {
  external: { anonymous_users: false, apple: false, github: false, google: false, email: true, phone: false },
  disable_signup: false,
  mailer_autoconfirm: false,
  saml_enabled: false,
}
const PRODUCTION = { ...DEVELOPMENT, external: { ...DEVELOPMENT.external, google: true, email: false } }

describe('authSettingsProblems', () => {
  it('accepts Google only, with sign-ups open', () => {
    expect(authSettingsProblems(PRODUCTION)).toEqual([])
  })

  it('flags password sign-in and a disabled Google (the development setup)', () => {
    expect(authSettingsProblems(DEVELOPMENT)).toEqual([
      'google sign-in must be enabled',
      'email sign-in must be disabled',
    ])
  })

  it('flags anonymous sign-ins and any other provider', () => {
    const settings = { ...PRODUCTION, external: { ...PRODUCTION.external, anonymous_users: true, github: true } }
    expect(authSettingsProblems(settings)).toEqual([
      'anonymous_users sign-in must be disabled',
      'github sign-in must be disabled',
    ])
  })

  it('flags closed sign-ups and SAML', () => {
    expect(authSettingsProblems({ ...PRODUCTION, disable_signup: true, saml_enabled: true })).toEqual([
      'sign-ups must stay open (drivers sign up with Google)',
      'SAML must be disabled',
    ])
  })

  it('flags a response without providers', () => {
    expect(authSettingsProblems({})).toEqual(['the Auth settings have no "external" providers'])
  })
})
```

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm test scripts/lib/prod-target.test.mjs scripts/lib/auth-settings.test.mjs
```

Expected: FAIL (modules missing).

- [ ] **Step 2: Implement the guard and the Auth settings check**

Create `scripts/lib/prod-target.mjs`:

```js
// Guard for scripts/production.mjs, the ONLY code that talks to the PRODUCTION Supabase project.
// It runs only inside the "Production database" GitHub workflow on main (never from a laptop),
// with an access token scoped to the production project. Production never gets seed data or pgTAP.

const REF_FORMAT = /^[a-z]{20}$/
const WORKFLOW = 'Production database'

/**
 * @param {Record<string, string | undefined>} env
 * @returns {{ ref: string }}
 */
export function readProdTarget(env) {
  if (env.GITHUB_ACTIONS !== 'true' || env.GITHUB_WORKFLOW !== WORKFLOW) {
    throw new Error(`Production commands only run in the "${WORKFLOW}" GitHub workflow`)
  }
  if (env.GITHUB_REF !== 'refs/heads/main') {
    throw new Error('Production commands only run on main')
  }
  const ref = env.SUPABASE_PROD_REF
  if (!ref || !REF_FORMAT.test(ref)) {
    throw new Error('Missing SUPABASE_PROD_REF (20 lowercase letters)')
  }
  if (env.SUPABASE_DEV_REF && env.SUPABASE_DEV_REF === ref) {
    throw new Error('SUPABASE_PROD_REF is the development project')
  }
  if (!env.SUPABASE_ACCESS_TOKEN) {
    throw new Error('Missing SUPABASE_ACCESS_TOKEN (token scoped to the production project)')
  }
  // With a password the CLI is not limited by the token's permissions.
  if (env.SUPABASE_DB_PASSWORD) {
    throw new Error('Do not pass a database password: production uses the scoped token only')
  }
  return { ref }
}
```

Create `scripts/lib/auth-settings.mjs`:

```js
// Production Auth must be Google only (spec 9.1): no password sign-in, no anonymous sign-ins,
// sign-ups open (drivers register themselves). Reads the public GET /auth/v1/settings response.

const REQUIRED = { google: true, email: false, phone: false, anonymous_users: false }

/**
 * @param {unknown} settings
 * @returns {string[]} the problems found, empty when the settings are right
 */
export function authSettingsProblems(settings) {
  const external = settings?.external
  if (!external || typeof external !== 'object') return ['the Auth settings have no "external" providers']

  const problems = []
  for (const [provider, expected] of Object.entries(REQUIRED)) {
    if (external[provider] !== expected) {
      problems.push(`${provider} sign-in must be ${expected ? 'enabled' : 'disabled'}`)
    }
  }
  for (const [provider, enabled] of Object.entries(external)) {
    if (!(provider in REQUIRED) && enabled === true) problems.push(`${provider} sign-in must be disabled`)
  }
  if (settings.disable_signup !== false) problems.push('sign-ups must stay open (drivers sign up with Google)')
  if (settings.saml_enabled === true) problems.push('SAML must be disabled')
  return problems
}
```

Note the order in the second test: `REQUIRED` is iterated first (`google`, then `email`), so the expected array is `['google …', 'email …']`.

```bash
pnpm test scripts/lib/prod-target.test.mjs scripts/lib/auth-settings.test.mjs
```

Expected: PASS.

- [ ] **Step 3: The production entry point**

Create `scripts/production.mjs`:

```js
// The ONLY script that talks to the PRODUCTION Supabase project (guard: scripts/lib/prod-target.mjs).
// Run only by .github/workflows/production.yml, on main:
//   node scripts/production.mjs migrate [--dry-run]   apply the pending migrations
//   node scripts/production.mjs verify                read-only privilege checks
//   node scripts/production.mjs verify-auth           Google only, no password, no anonymous
//   node scripts/production.mjs advisors              security and performance advisors
// It never seeds data and never runs pgTAP.
import { readAllowlist, reportAdvisors } from './lib/advisors.mjs'
import { authSettingsProblems } from './lib/auth-settings.mjs'
import { PRIVILEGE_CHECKS_FILE, printChecks, readChecks } from './lib/checks.mjs'
import { readProdTarget } from './lib/prod-target.mjs'
import { supabaseJson, supabaseRun } from './lib/supabase-cli.mjs'

const [command, ...flags] = process.argv.slice(2)
const { ref } = readProdTarget(process.env)

async function verifyAuth() {
  const key = process.env.SUPABASE_PROD_PUBLISHABLE_KEY
  if (!key?.startsWith('sb_publishable_')) throw new Error('Missing SUPABASE_PROD_PUBLISHABLE_KEY (sb_publishable_...)')
  const response = await fetch(`https://${ref}.supabase.co/auth/v1/settings`, { headers: { apikey: key } })
  if (!response.ok) throw new Error(`GET /auth/v1/settings answered ${response.status}`)
  const problems = authSettingsProblems(await response.json())
  for (const problem of problems) console.error(`✗ ${problem}`)
  if (problems.length === 0) console.log('✓ Auth: Google only, no password sign-in, no anonymous sign-ins, sign-ups open.')
  return problems.length === 0
}

let ok = true
switch (command) {
  case 'migrate':
    supabaseRun(
      flags.includes('--dry-run') ? ['db', 'push', '--skip-vault', '--dry-run'] : ['db', 'push', '--skip-vault', '--yes'],
      { ref },
    )
    break
  case 'verify':
    ok = printChecks(readChecks(supabaseJson(['db', 'query', '--read-only', '-f', PRIVILEGE_CHECKS_FILE], { ref })))
    break
  case 'verify-auth':
    ok = await verifyAuth()
    break
  case 'advisors':
    ok = reportAdvisors(supabaseJson(['db', 'advisors', '--type', 'all', '--level', 'info'], { ref }), readAllowlist())
    break
  default:
    console.error('Usage: production.mjs <migrate [--dry-run] | verify | verify-auth | advisors>')
    ok = false
}
process.exit(ok ? 0 : 1)
```

- [ ] **Step 4: Prove the guard locally (it must refuse)**

```bash
node scripts/production.mjs verify; echo "exit: $?"
GITHUB_ACTIONS=true GITHUB_WORKFLOW=CI node scripts/production.mjs verify; echo "exit: $?"
```

Expected: both stop with `Error: Production commands only run in the "Production database" GitHub workflow` and exit 1, before touching any project.

- [ ] **Step 5: The workflow**

Create `.github/workflows/production.yml`:

```yaml
name: Production database

# Applies the migrations to the PRODUCTION Supabase project and checks it, read-only.
# Manual on purpose: dispatching it on main is the approval of a release (CLAUDE.md, "Release flow").
# Vercel holds each production deployment until "Migrate production" passes (Deployment Checks).
# It never seeds data and never runs pgTAP.
on:
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: supabase-production
  cancel-in-progress: false

jobs:
  migrate:
    name: Migrate production
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    env:
      SUPABASE_PROD_REF: ${{ vars.SUPABASE_PROD_REF }}
      # Only used by the guard, to refuse a production ref equal to the development one.
      SUPABASE_DEV_REF: ${{ secrets.SUPABASE_DEV_REF }}
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version: '22'
          cache: pnpm
      # The token is not in the environment of the install step.
      - run: pnpm install --frozen-lockfile
      - name: Pending migrations (dry run)
        run: node scripts/production.mjs migrate --dry-run
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_PROD_ACCESS_TOKEN }}
      - name: Apply migrations
        run: node scripts/production.mjs migrate
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_PROD_ACCESS_TOKEN }}
      - name: Read-only privilege checks
        run: node scripts/production.mjs verify
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_PROD_ACCESS_TOKEN }}
      - name: Auth settings (Google only)
        run: node scripts/production.mjs verify-auth
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_PROD_ACCESS_TOKEN }}
          SUPABASE_PROD_PUBLISHABLE_KEY: ${{ vars.SUPABASE_PROD_PUBLISHABLE_KEY }}
      - name: Supabase advisors
        run: node scripts/production.mjs advisors
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_PROD_ACCESS_TOKEN }}
```

GitHub only lets you dispatch a workflow that exists on the default branch, so this one is first run in task 14, after PR 1 is merged.

**Hardening if the repo becomes public or the account has GitHub Pro (open question 2).** Create the environment `production` (Settings → Environments) with "Deployment branches: Selected branches → `main`" (and, on a public repo, "Required reviewers: tonchiserra"); move the secret with `gh secret set SUPABASE_PROD_ACCESS_TOKEN --env production` (user's terminal) and `gh secret delete SUPABASE_PROD_ACCESS_TOKEN`; and add `environment: production` under `if:` in the job. With required reviewers available, the trigger can also become `push: branches: [main]`, since the approval then happens in GitHub.

- [ ] **Step 6: Review the workflow**

Load `gha-security-review` and review `.github/workflows/production.yml`. Expected: no findings. `workflow_dispatch` needs write access (only the owner), the job refuses any ref other than `main` (and so does the script), no `${{ }}` inside `run:`, the token is step-scoped and absent from `pnpm install`, `persist-credentials: false`, read-only `GITHUB_TOKEN`, third-party action pinned by SHA. Note for the record: a repository-level secret can be referenced by any workflow on any branch the owner pushes; `ci.yml` must never reference `SUPABASE_PROD_ACCESS_TOKEN` (task 15 checks it with `grep`).

- [ ] **Step 7: Document**

In `.env.db.example`, replace the last two lines with:

```bash
# Ref of the PRODUCTION project (20 letters). Set it as soon as the production project exists:
# every dev script refuses to run when the development values point to it. Production itself is
# only reached from the "Production database" GitHub workflow (scripts/production.mjs).
SUPABASE_PROD_REF=
```

In `CLAUDE.md`, add to "Rules":

```markdown
- **Production database:** only through the "Production database" workflow (`gh workflow run production.yml --ref main`), which runs `scripts/production.mjs` with a token scoped to the production project. Never from this Mac, never with the database password, never seed data or pgTAP. Reference data and the first admin: `supabase/production/*.sql` in the production SQL editor, run by the user.
```

- [ ] **Step 8: Commit and push**

```bash
pnpm lint && pnpm typecheck && pnpm test
git add scripts/lib/prod-target.mjs scripts/lib/prod-target.test.mjs scripts/lib/auth-settings.mjs \
  scripts/lib/auth-settings.test.mjs scripts/production.mjs .github/workflows/production.yml .env.db.example CLAUDE.md
git commit -m "ci: add the manual production database workflow with read-only checks

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

---

### Task 7: Production reference data and the first admin

Production never gets the fake seed, but it needs the town and the services catalog, and spec 2 and 7 say the first admin is assigned with SQL.

**Files:**
- Create: `supabase/production/bootstrap.sql`, `supabase/production/first-admin.sql`, `scripts/lib/bootstrap.test.mjs`

**Interfaces:**
- Produces: two scripts the user runs in the production SQL editor in task 14. The Vitest test keeps `bootstrap.sql`'s services identical to `supabase/seed.sql`'s.

- [ ] **Step 1: Write the failing test**

Create `scripts/lib/bootstrap.test.mjs`:

```js
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path) => readFileSync(new URL(`../../supabase/${path}`, import.meta.url), 'utf8')

/** The VALUES rows of the `insert into public.services` statement of a SQL file. */
function serviceRows(sql) {
  const match = /insert into public\.services \(slug, name, icon\) values\s*([\s\S]*?)(?:\s*on conflict[\s\S]*?)?;/.exec(sql)
  if (!match) throw new Error('No insert into public.services found')
  return match[1]
    .split('\n')
    .map((line) => line.trim().replace(/,$/, ''))
    .filter(Boolean)
}

describe('production bootstrap', () => {
  it('loads the same services catalog as the development seed', () => {
    const production = serviceRows(read('production/bootstrap.sql'))
    expect(production).toHaveLength(7)
    expect(production).toEqual(serviceRows(read('seed.sql')))
  })

  it('never loads people, drivers or their data', () => {
    const sql = read('production/bootstrap.sql').toLowerCase()
    for (const table of ['drivers', 'driver_services', 'profiles', 'fares', 'duty_shifts', 'shared_rides', 'availabilities', 'invitations']) {
      expect(sql).not.toContain(`insert into public.${table}`)
    }
    expect(sql).not.toContain('auth.users')
  })

  it('promotes the first admin only when exactly one user exists', () => {
    const sql = read('production/first-admin.sql')
    expect(sql).toContain('if v_users <> 1 then')
    expect(sql).toContain("update public.profiles set role = 'admin'")
  })
})
```

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm test scripts/lib/bootstrap.test.mjs
```

Expected: FAIL (`ENOENT … supabase/production/bootstrap.sql`).

- [ ] **Step 2: Write the two scripts**

Create `supabase/production/bootstrap.sql`:

```sql
-- =====================================================================
-- Rumbo · Reference data for the PRODUCTION project
-- The first town and the services catalog: real, public data, no people.
-- Drivers, destinations and base fares are loaded from the admin panel.
-- Run it in the SQL editor of rumbo-produccion. Running it again changes
-- nothing: existing rows are kept.
-- The services must match supabase/seed.sql (scripts/lib/bootstrap.test.mjs).
-- =====================================================================

begin;

insert into public.towns (slug, name, province) values
  ('totoras', 'Totoras', 'Santa Fe')
on conflict (slug) do nothing;

insert into public.services (slug, name, icon) values
  ('dentro-del-pueblo', 'Dentro del pueblo', 'home'),
  ('larga-distancia', 'Larga distancia', 'road'),
  ('aeropuerto', 'Aeropuerto', 'plane'),
  ('viajes-compartidos', 'Viajes compartidos', 'group'),
  ('mascotas', 'Acepta mascotas', 'pet'),
  ('equipaje-grande', 'Equipaje grande', 'luggage'),
  ('accesible', 'Accesible', 'accessible')
on conflict (slug) do nothing;

commit;

select (select count(*) from public.towns where slug = 'totoras' and active)::int as towns,
       (select count(*) from public.services)::int as services;
```

Create `supabase/production/first-admin.sql`:

```sql
-- =====================================================================
-- Rumbo · First admin of the PRODUCTION project (spec 2 and 7: the role
-- is only changed through SQL).
-- 1. Sign in with Google on the production site, so your user exists.
-- 2. Run this in the SQL editor of rumbo-produccion.
-- It refuses unless exactly one user exists, so it can only promote the
-- first person who signed in. If someone else signed in first, promote
-- by id instead: update public.profiles set role = 'admin' where id = '<id from auth.users>';
-- =====================================================================

do $$
declare
  v_users int;
begin
  select count(*) into v_users from auth.users;
  if v_users <> 1 then
    raise exception 'Expected exactly 1 user in auth.users, found %', v_users;
  end if;
  update public.profiles set role = 'admin' where id = (select id from auth.users);
  if not found then
    raise exception 'The user has no profile (the on_auth_user_created trigger did not run)';
  end if;
end $$;

select u.email, p.role from public.profiles p join auth.users u on u.id = p.id;
```

- [ ] **Step 3: Run the tests**

```bash
pnpm test scripts/lib/bootstrap.test.mjs
```

Expected: PASS (3 tests). If the seed's catalog changed in plans 3 or 4, copy its rows into `bootstrap.sql` exactly.

- [ ] **Step 4: Commit and push**

```bash
pnpm lint && pnpm test
git add supabase/production/bootstrap.sql supabase/production/first-admin.sql scripts/lib/bootstrap.test.mjs
git commit -m "feat(db): add the production reference data and first-admin scripts

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

---

### Task 8: Dependabot

Spec 12: automatic alerts and prompt patch updates for Next, React and Supabase. Decision 5 explains the secrets.

**Files:**
- Create: `.github/dependabot.yml`

**Interfaces:**
- Consumes: the CI jobs of task 1 (their `github.actor != 'dependabot[bot]'` conditions).
- Produces: weekly grouped PRs with Conventional Commit titles (`chore(deps): …`, `chore(deps-dev): …`, `ci: …`), and the Dependabot secrets.

- [ ] **Step 1: Write the configuration**

Create `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
      day: monday
      time: '06:00'
      timezone: America/Argentina/Buenos_Aires
    # Version updates wait a week after a release (supply chain); security updates do not wait.
    cooldown:
      default-days: 7
    open-pull-requests-limit: 5
    commit-message:
      prefix: chore(deps)
      prefix-development: chore(deps-dev)
    groups:
      framework:
        patterns: ['next', 'eslint-config-next', 'react', 'react-dom', '@types/react', '@types/react-dom']
      supabase:
        patterns: ['@supabase/*', 'supabase']
      vercel:
        patterns: ['@vercel/*']
      tooling:
        dependency-type: development
        update-types: [minor, patch]
    ignore:
      # typescript-eslint does not support TypeScript 7: TypeScript stays at 6.0.3 (CLAUDE.md).
      - dependency-name: typescript
      # Node 22 runs CI, Vercel and the Mac (engines).
      - dependency-name: '@types/node'
        update-types: ['version-update:semver-major']

  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
      day: monday
      time: '06:00'
      timezone: America/Argentina/Buenos_Aires
    cooldown:
      default-days: 7
    commit-message:
      prefix: ci
    groups:
      actions:
        patterns: ['*']
```

Dependabot keeps SHA-pinned actions pinned and updates the version comment.

- [ ] **Step 2 (with confirmation): Dependabot secrets and security updates**

Dependabot runs only get Dependabot secrets: development values only, never an access token.

```bash
cd /Users/tonchi/Desktop/Projects/transporte
for name in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; do
  printf %s "$(grep "^${name}=" .env.local | cut -d= -f2-)" | gh secret set "$name" --app dependabot
done
for name in SUPABASE_DEV_REF SUPABASE_DEV_DB_URL; do
  printf %s "$(grep "^${name}=" .env.db | cut -d= -f2-)" | gh secret set "$name" --app dependabot
done
grep -q '^E2E_PASSWORD=' .env.db && printf %s "$(grep '^E2E_PASSWORD=' .env.db | cut -d= -f2-)" | gh secret set E2E_PASSWORD --app dependabot
gh secret list --app dependabot
gh api -X PUT repos/tonchiserra/rumbo/vulnerability-alerts
gh api -X PUT repos/tonchiserra/rumbo/automated-security-fixes
gh api repos/tonchiserra/rumbo/automated-security-fixes
```

Expected: five Dependabot secrets (if `E2E_PASSWORD` is not in `.env.db`, the user sets it with `gh secret set E2E_PASSWORD --app dependabot` in their own terminal) and `{"enabled":true,…}`.

- [ ] **Step 3: Commit, push and check the parser**

```bash
git add .github/dependabot.yml
git commit -m "ci: add Dependabot for npm and GitHub Actions with a 7-day cooldown

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

Dependabot reads the configuration from the default branch, so it starts after task 14's merge. Then check Insights → Dependency graph → Dependabot: the `npm` and `github-actions` entries must show "Last checked" without errors (pnpm 11 lockfiles are supported; a lockfile split into two YAML documents is not, and ours is a single document). Record the result in "Execution notes".

---

### Task 9: Web Analytics and Speed Insights

Spec 11 observability: Vercel logs (built in), Speed Insights and Web Analytics within the free limits (decision 8).

**Files:**
- Modify: `package.json`, `pnpm-lock.yaml`, `src/app/layout.tsx`
- Create: `e2e/observability.spec.ts`

**Interfaces:**
- Produces: `<Analytics />` and `<SpeedInsights />` rendered only when `process.env.VERCEL_ENV === 'production'`. `e2e/observability.spec.ts` expects 0 Vercel scripts locally and 2 when `BASE_URL` (production smoke, task 12) is set.

- [ ] **Step 1: Write the failing E2E test**

Create `e2e/observability.spec.ts`:

```ts
import { expect, test } from '@playwright/test'

// BASE_URL is only set by .github/workflows/production-smoke.yml: production is the only target with analytics.
const onProduction = Boolean(process.env.BASE_URL)

test('Web Analytics and Speed Insights load only on the production deployment', async ({ page }) => {
  await page.goto('/totoras')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForLoadState('networkidle')

  const scripts = page.locator('script[src*="/_vercel/insights/script.js"], script[src*="/_vercel/speed-insights/script.js"]')
  await expect(scripts).toHaveCount(onProduction ? 2 : 0)
})
```

Locally (and in CI) this already passes with 0 scripts; it fails in the production smoke until the components exist. It guards both directions.

- [ ] **Step 2: Install the packages**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm add -E @vercel/analytics@2.0.1 @vercel/speed-insights@2.1.0
```

- [ ] **Step 3: Render them on Vercel production only**

Replace `src/app/layout.tsx`:

```tsx
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import type { Metadata, Viewport } from 'next'
import { APP_NAME, THEME_COLOR } from '@/lib/config/app'
import './globals.css'

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: 'Remises, guardias y viajes compartidos de tu pueblo.',
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: THEME_COLOR,
}

/**
 * Web Analytics and Speed Insights only on the Vercel production deployment: previews and CI do not
 * spend the Hobby quotas. Their scripts are same-origin (/_vercel/...), so the static CSP allows them.
 * Both components wrap their search-params hooks in <Suspense> themselves.
 */
const observability = process.env.VERCEL_ENV === 'production'

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>
        {children}
        {observability ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  )
}
```

- [ ] **Step 4: Verify locally**

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm build >/dev/null && (pnpm start --port 3100 >/tmp/rumbo-start.log 2>&1 &) && sleep 5
curl -s http://localhost:3100/totoras | grep -c "_vercel/" ; pkill -f "next start --port 3100"
VERCEL_ENV=production pnpm build 2>&1 | tail -3; echo "exit: ${pipestatus[1]}"
```

Expected: `0` occurrences without `VERCEL_ENV` and a successful build with `VERCEL_ENV=production` (the components compile; their scripts are injected on the client, so they are verified in the production smoke).

- [ ] **Step 5: Commit and push**

```bash
git add package.json pnpm-lock.yaml src/app/layout.tsx e2e/observability.spec.ts
git commit -m "feat(observability): add Web Analytics and Speed Insights on Vercel production

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

---

### Task 10: Keep-alive with Vercel Schedules and `vercel.ts`

Free Supabase projects pause after 7 days without activity (spec 14). A private Vercel Schedule function runs a minimal anonymous query against each project every day (decision 7). `vercel.ts` also pins the functions to `gru1`.

**Files:**
- Create: `src/lib/keep-alive.ts`, `src/lib/keep-alive.test.ts`, `src/app/api/keep-alive/route.ts`, `vercel.ts`
- Modify: `package.json`, `pnpm-lock.yaml`

**Interfaces:**
- Produces:
  - `type KeepAliveTarget = { name: 'deployment' | 'development'; url: string; publishableKey: string }`
  - `type PingResult = { name: KeepAliveTarget['name']; ok: boolean; status: number | null }`
  - `keepAliveTargets(env: Record<string, string | undefined>): KeepAliveTarget[]`
  - `pingTarget(target: KeepAliveTarget, fetchImpl?: typeof fetch): Promise<PingResult>`
  - `keepAlive(targets: KeepAliveTarget[], fetchImpl?: typeof fetch): Promise<PingResult[]>`
  - `POST /api/keep-alive` (private: `schedule/v1beta` trigger), schedule `supabase-keep-alive` (keep this name stable: renaming deletes its history).
  - Vercel env (task 14): `KEEP_ALIVE_DEV_SUPABASE_URL`, `KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY`, Production only.

- [ ] **Step 1: Write the failing tests**

Create `src/lib/keep-alive.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest'
import { keepAlive, keepAliveTargets, pingTarget, type KeepAliveTarget } from './keep-alive'

const DEPLOYMENT = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://prodprodprodprodprod.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_PRODPRODPRODPRODPROD',
}
const DEVELOPMENT = {
  KEEP_ALIVE_DEV_SUPABASE_URL: 'https://devdevdevdevdevdevdevd.supabase.co',
  KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_DEVDEVDEVDEVDEVDEVDEV',
}
const TARGET: KeepAliveTarget = {
  name: 'deployment',
  url: DEPLOYMENT.NEXT_PUBLIC_SUPABASE_URL,
  publishableKey: DEPLOYMENT.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
}

describe('keepAliveTargets', () => {
  it('pings only the deployment project when no development project is configured', () => {
    expect(keepAliveTargets(DEPLOYMENT)).toEqual([TARGET])
  })

  it('adds the development project when both of its variables are set', () => {
    expect(keepAliveTargets({ ...DEPLOYMENT, ...DEVELOPMENT })).toEqual([
      TARGET,
      {
        name: 'development',
        url: DEVELOPMENT.KEEP_ALIVE_DEV_SUPABASE_URL,
        publishableKey: DEVELOPMENT.KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY,
      },
    ])
  })

  it('fails if only one development variable is set', () => {
    expect(() =>
      keepAliveTargets({ ...DEPLOYMENT, KEEP_ALIVE_DEV_SUPABASE_URL: DEVELOPMENT.KEEP_ALIVE_DEV_SUPABASE_URL }),
    ).toThrow(/KEEP_ALIVE_DEV_SUPABASE_URL/)
  })

  it('fails if the deployment variables are missing', () => {
    expect(() => keepAliveTargets({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL/)
  })

  it('fails if the development project is the deployment project', () => {
    expect(() =>
      keepAliveTargets({
        ...DEPLOYMENT,
        KEEP_ALIVE_DEV_SUPABASE_URL: DEPLOYMENT.NEXT_PUBLIC_SUPABASE_URL,
        KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY: DEVELOPMENT.KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY,
      }),
    ).toThrow(/same/)
  })
})

describe('pingTarget', () => {
  it('reads one town id with the publishable key', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('[]', { status: 200 }))
    await expect(pingTarget(TARGET, fetchImpl)).resolves.toEqual({ name: 'deployment', ok: true, status: 200 })

    const call = fetchImpl.mock.calls[0]
    expect(call).toBeDefined()
    const [url, init] = call as Parameters<typeof fetch>
    expect(String(url)).toBe('https://prodprodprodprodprod.supabase.co/rest/v1/towns?select=id&limit=1')
    expect(new Headers(init?.headers).get('apikey')).toBe(TARGET.publishableKey)
    expect(new Headers(init?.headers).has('authorization')).toBe(false)
  })

  it('reports an HTTP error', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('paused', { status: 503 }))
    await expect(pingTarget(TARGET, fetchImpl)).resolves.toEqual({ name: 'deployment', ok: false, status: 503 })
  })

  it('reports a network error without throwing', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(pingTarget(TARGET, fetchImpl)).resolves.toEqual({ name: 'deployment', ok: false, status: null })
  })
})

describe('keepAlive', () => {
  it('pings every target', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('[]', { status: 200 }))
    const targets = keepAliveTargets({ ...DEPLOYMENT, ...DEVELOPMENT })
    const results = await keepAlive(targets, fetchImpl)
    expect(results.map((result) => [result.name, result.ok])).toEqual([
      ['deployment', true],
      ['development', true],
    ])
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})
```

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm test src/lib/keep-alive.test.ts
```

Expected: FAIL (`./keep-alive` does not exist).

- [ ] **Step 2: Implement the library**

Create `src/lib/keep-alive.ts`:

```ts
import { z } from 'zod'

/**
 * Daily keep-alive (spec 14): free Supabase projects pause after 7 days without activity.
 * Each ping is an anonymous read with the publishable key, subject to RLS. Never the secret key.
 */
export type KeepAliveTarget = { name: 'deployment' | 'development'; url: string; publishableKey: string }
export type PingResult = { name: KeepAliveTarget['name']; ok: boolean; status: number | null }

const targetSchema = z.object({ url: z.url(), publishableKey: z.string().min(20) })
const TIMEOUT_MS = 10_000

function parseTarget(
  name: KeepAliveTarget['name'],
  values: { url: string | undefined; publishableKey: string | undefined },
  variables: string,
): KeepAliveTarget {
  const result = targetSchema.safeParse(values)
  if (!result.success) throw new Error(`Keep-alive: invalid or missing ${variables}`)
  return { name, ...result.data }
}

/** The deployment's own project and, when both variables are set, the development project. */
export function keepAliveTargets(env: Record<string, string | undefined>): KeepAliveTarget[] {
  const deployment = parseTarget(
    'deployment',
    { url: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
    'NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  )
  if (!env.KEEP_ALIVE_DEV_SUPABASE_URL && !env.KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY) return [deployment]

  const development = parseTarget(
    'development',
    { url: env.KEEP_ALIVE_DEV_SUPABASE_URL, publishableKey: env.KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY },
    'KEEP_ALIVE_DEV_SUPABASE_URL / KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY',
  )
  if (new URL(development.url).origin === new URL(deployment.url).origin) {
    throw new Error('Keep-alive: the development project is the same as the deployment project')
  }
  return [deployment, development]
}

/** Minimal anonymous read: the id of one town (towns are public). */
export async function pingTarget(target: KeepAliveTarget, fetchImpl: typeof fetch = fetch): Promise<PingResult> {
  const url = new URL('/rest/v1/towns?select=id&limit=1', target.url)
  try {
    const response = await fetchImpl(url, {
      headers: { apikey: target.publishableKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    await response.body?.cancel()
    return { name: target.name, ok: response.ok, status: response.status }
  } catch {
    return { name: target.name, ok: false, status: null }
  }
}

export function keepAlive(targets: KeepAliveTarget[], fetchImpl: typeof fetch = fetch): Promise<PingResult[]> {
  return Promise.all(targets.map((target) => pingTarget(target, fetchImpl)))
}
```

```bash
pnpm test src/lib/keep-alive.test.ts
```

Expected: PASS (9 tests).

- [ ] **Step 3: Install the packages**

```bash
pnpm add -E @vercel/schedules@0.0.3
pnpm add -D -E @vercel/config@0.15.0
```

- [ ] **Step 4: The private route handler**

Create `src/app/api/keep-alive/route.ts`:

```ts
import { handleSchedule } from '@vercel/schedules'
import { keepAlive, keepAliveTargets } from '@/lib/keep-alive'

/**
 * Target of the daily Vercel Schedule "supabase-keep-alive" (vercel.ts). The schedule/v1beta trigger
 * makes this function private: only Vercel's scheduler can invoke it. handleSchedule answers 400 to
 * anything that is not a schedule run. A thrown error becomes a 500 in the schedule's history (no retry).
 */
export const POST = handleSchedule(async (metadata) => {
  const results = await keepAlive(keepAliveTargets(process.env))
  console.log(JSON.stringify({ schedule: metadata.name, executionId: metadata.executionId, results }))

  const failed = results.filter((result) => !result.ok)
  if (failed.length > 0) {
    throw new Error(
      `Keep-alive failed for: ${failed.map((result) => `${result.name} (${result.status ?? 'network error'})`).join(', ')}`,
    )
  }
})
```

- [ ] **Step 5: `vercel.ts`**

Create `vercel.ts`:

```ts
import type { VercelConfig } from '@vercel/config/v1'

export const config: VercelConfig = {
  framework: 'nextjs',
  // Next to both Supabase projects (sa-east-1, São Paulo). Hobby allows any single region.
  regions: ['gru1'],
  functions: {
    // Private: the schedule trigger leaves this function without a public URL (@vercel/schedules README).
    'src/app/api/keep-alive/route.ts': {
      experimentalTriggers: [{ type: 'schedule/v1beta' }],
    },
  },
  schedules: {
    // Keep the name stable: renaming deletes the schedule and its history. Hobby jitter is always 15 min.
    'supabase-keep-alive': {
      schedule: '0 9 * * *',
      timezone: 'America/Argentina/Buenos_Aires',
      // Build output path of the route (.vercel/output/functions/api/keep-alive.func), not the source file.
      function: 'api/keep-alive',
    },
  },
}
```

- [ ] **Step 6: Verify locally**

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm build 2>&1 | grep -E "api/keep-alive|exit|Error" ; echo "exit: ${pipestatus[1]}"
```

Expected: lint and types clean (`vercel.ts` is type-checked against `@vercel/config`), Vitest green, and the build route table lists `ƒ /api/keep-alive` (dynamic). The function identifier and the privacy are verified on Vercel in task 13 (preview) and task 14 (production).

- [ ] **Step 7: Commit and push**

```bash
git add package.json pnpm-lock.yaml src/lib/keep-alive.ts src/lib/keep-alive.test.ts src/app/api/keep-alive/route.ts vercel.ts
git commit -m "feat(ops): add the daily Supabase keep-alive schedule and pin functions to gru1

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

---

### Task 11: Lighthouse CI with fixed budgets

Spec 13: mobile, simulated 4G; LCP ≤ 2.5 s, INP ≤ 200 ms (TBT as the lab proxy, decision 6), CLS ≤ 0.05, first-load JS ≤ 150 KB gzip on the public routes. Tuned once after measuring, then fixed.

**Files:**
- Create: `lighthouserc.json`, `scripts/lib/lighthouse.mjs`, `scripts/lib/lighthouse.test.mjs`, `scripts/lighthouse-summary.mjs`
- Modify: `package.json`, `pnpm-lock.yaml`, `.github/workflows/ci.yml` (new job), `CLAUDE.md`

**Interfaces:**
- Produces: the check "Lighthouse (mobile, simulated 4G)"; `pnpm test:lighthouse` (CI only); `pnpm lighthouse:summary` (a per-page table in the job summary). Library: `METRICS`, `median(values)`, `scriptBytes(lhr)`, `summarizeRuns(lhrs)`, `budgetsFrom(config)`, `toMarkdown(summary, budgets)`.

- [ ] **Step 1: Write the failing tests for the summary**

Create `scripts/lib/lighthouse.test.mjs`:

```js
import { describe, expect, it } from 'vitest'
import { budgetsFrom, median, scriptBytes, summarizeRuns, toMarkdown } from './lighthouse.mjs'

const lhr = (url, { lcp, cls, tbt, js }) => ({
  requestedUrl: url,
  audits: {
    'largest-contentful-paint': { numericValue: lcp },
    'cumulative-layout-shift': { numericValue: cls },
    'total-blocking-time': { numericValue: tbt },
    'resource-summary': {
      details: {
        items: [
          { resourceType: 'total', transferSize: js + 50_000 },
          { resourceType: 'script', transferSize: js },
        ],
      },
    },
  },
})

const CONFIG = {
  ci: {
    assert: {
      assertions: {
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.05 }],
        'total-blocking-time': ['error', { maxNumericValue: 200 }],
        'resource-summary:script:size': ['error', { maxNumericValue: 153600 }],
      },
    },
  },
}

describe('median', () => {
  it('takes the middle value, or the mean of the two middle ones', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 2, 3])).toBe(2.5)
    expect(median([])).toBeNaN()
  })
})

describe('scriptBytes', () => {
  it('reads the transferred bytes of the scripts', () => {
    expect(scriptBytes(lhr('http://localhost:3200/totoras', { lcp: 1, cls: 0, tbt: 0, js: 1234 }))).toBe(1234)
    expect(scriptBytes({ audits: {} })).toBe(0)
  })
})

describe('summarizeRuns', () => {
  it('groups the runs by page and takes the median of each metric', () => {
    const runs = [
      lhr('http://localhost:3200/totoras', { lcp: 1800, cls: 0, tbt: 50, js: 100_000 }),
      lhr('http://localhost:3200/totoras', { lcp: 2000, cls: 0.01, tbt: 70, js: 100_000 }),
      lhr('http://localhost:3200/totoras', { lcp: 1900, cls: 0, tbt: 60, js: 100_000 }),
      lhr('http://localhost:3200/totoras/guardias', { lcp: 1500, cls: 0, tbt: 30, js: 90_000 }),
    ]
    expect(summarizeRuns(runs)).toEqual([
      { page: '/totoras', runs: 3, values: { lcp: 1900, cls: 0, tbt: 60, js: 100_000 } },
      { page: '/totoras/guardias', runs: 1, values: { lcp: 1500, cls: 0, tbt: 30, js: 90_000 } },
    ])
  })
})

describe('budgetsFrom and toMarkdown', () => {
  it('prints one row per page plus the budgets', () => {
    const summary = [{ page: '/totoras', runs: 3, values: { lcp: 1900, cls: 0, tbt: 60, js: 102_400 } }]
    expect(budgetsFrom(CONFIG)).toEqual({ lcp: 2500, cls: 0.05, tbt: 200, js: 153600 })
    expect(toMarkdown(summary, budgetsFrom(CONFIG))).toBe(
      [
        '### Lighthouse (median of the runs)',
        '',
        '| Page | LCP (ms) | CLS | TBT (ms) | JS (KiB) |',
        '|---|---:|---:|---:|---:|',
        '| /totoras (3 runs) | 1900 | 0.000 | 60 | 100.0 |',
        '| **Budget** | 2500 | 0.050 | 200 | 150.0 |',
        '',
      ].join('\n'),
    )
  })
})
```

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm test scripts/lib/lighthouse.test.mjs
```

Expected: FAIL (`./lighthouse.mjs` does not exist).

- [ ] **Step 2: Implement the summary**

Create `scripts/lib/lighthouse.mjs`:

```js
// Summarizes Lighthouse CI runs (.lighthouseci/lhr-*.json): the median of each budget metric per page.

export const METRICS = [
  { key: 'lcp', audit: 'largest-contentful-paint', label: 'LCP (ms)', format: (v) => String(Math.round(v)) },
  { key: 'cls', audit: 'cumulative-layout-shift', label: 'CLS', format: (v) => v.toFixed(3) },
  { key: 'tbt', audit: 'total-blocking-time', label: 'TBT (ms)', format: (v) => String(Math.round(v)) },
  { key: 'js', audit: 'resource-summary:script:size', label: 'JS (KiB)', format: (v) => (v / 1024).toFixed(1) },
]

/** @param {number[]} values */
export function median(values) {
  if (values.length === 0) return Number.NaN
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/** Transferred bytes of the scripts the page loaded (gzip with `next start`). */
export function scriptBytes(lhr) {
  const items = lhr.audits?.['resource-summary']?.details?.items ?? []
  return items.find((item) => item.resourceType === 'script')?.transferSize ?? 0
}

function metricValue(lhr, metric) {
  if (metric.key === 'js') return scriptBytes(lhr)
  return lhr.audits?.[metric.audit]?.numericValue ?? Number.NaN
}

/** @returns {{ page: string, runs: number, values: Record<string, number> }[]} sorted by page */
export function summarizeRuns(lhrs) {
  const byPage = new Map()
  for (const lhr of lhrs) {
    const page = new URL(lhr.requestedUrl).pathname
    byPage.set(page, [...(byPage.get(page) ?? []), lhr])
  }
  return [...byPage.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([page, runs]) => ({
      page,
      runs: runs.length,
      values: Object.fromEntries(METRICS.map((metric) => [metric.key, median(runs.map((run) => metricValue(run, metric)))])),
    }))
}

/** The maxNumericValue of each budget in lighthouserc.json, by metric key. */
export function budgetsFrom(config) {
  const assertions = config.ci?.assert?.assertions ?? {}
  return Object.fromEntries(METRICS.map((metric) => [metric.key, assertions[metric.audit]?.[1]?.maxNumericValue ?? Number.NaN]))
}

export function toMarkdown(summary, budgets) {
  const header = `| Page | ${METRICS.map((metric) => metric.label).join(' | ')} |`
  const divider = `|---|${METRICS.map(() => '---:').join('|')}|`
  const rows = summary.map(
    (row) => `| ${row.page} (${row.runs} runs) | ${METRICS.map((metric) => metric.format(row.values[metric.key])).join(' | ')} |`,
  )
  const budget = `| **Budget** | ${METRICS.map((metric) => metric.format(budgets[metric.key])).join(' | ')} |`
  return ['### Lighthouse (median of the runs)', '', header, divider, ...rows, budget, ''].join('\n')
}
```

Create `scripts/lighthouse-summary.mjs`:

```js
// Prints the per-page medians of the last Lighthouse CI run and, in GitHub Actions, adds them to the
// job summary. Used once to tune the budgets in lighthouserc.json, and kept to watch them on every PR.
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { budgetsFrom, summarizeRuns, toMarkdown } from './lib/lighthouse.mjs'

const DIRECTORY = new URL('../.lighthouseci/', import.meta.url)
const files = existsSync(DIRECTORY) ? readdirSync(DIRECTORY).filter((file) => /^lhr-.*\.json$/.test(file)) : []
if (files.length === 0) {
  console.error('No Lighthouse results in .lighthouseci/ (run pnpm test:lighthouse first).')
  process.exit(1)
}

const lhrs = files.map((file) => JSON.parse(readFileSync(new URL(file, DIRECTORY), 'utf8')))
const config = JSON.parse(readFileSync(new URL('../lighthouserc.json', import.meta.url), 'utf8'))
const markdown = toMarkdown(summarizeRuns(lhrs), budgetsFrom(config))

console.log(markdown)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`)
```

```bash
pnpm test scripts/lib/lighthouse.test.mjs
```

Expected: PASS.

- [ ] **Step 3: Lighthouse CI configuration with the spec ceilings**

```bash
pnpm add -D -E @lhci/cli@0.16.1
```

Create `lighthouserc.json`:

```json
{
  "ci": {
    "collect": {
      "startServerCommand": "pnpm start --port 3200",
      "startServerReadyPattern": "Ready in",
      "startServerReadyTimeout": 60000,
      "url": [
        "http://localhost:3200/totoras",
        "http://localhost:3200/totoras/guardias",
        "http://localhost:3200/totoras/conductores",
        "http://localhost:3200/totoras/conductores/ana-perez",
        "http://localhost:3200/totoras/viajes",
        "http://localhost:3200/totoras/tarifas"
      ],
      "numberOfRuns": 3,
      "settings": {
        "formFactor": "mobile",
        "throttlingMethod": "simulate",
        "onlyCategories": ["performance", "accessibility", "best-practices", "seo"]
      }
    },
    "assert": {
      "assertions": {
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500, "aggregationMethod": "median-run" }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.05, "aggregationMethod": "median-run" }],
        "total-blocking-time": ["error", { "maxNumericValue": 200, "aggregationMethod": "median-run" }],
        "resource-summary:script:size": ["error", { "maxNumericValue": 153600, "aggregationMethod": "median-run" }]
      }
    },
    "upload": {
      "target": "filesystem",
      "outputDir": ".lighthouseci/reports"
    }
  }
}
```

The reports stay in the run's artifacts; `temporary-public-storage` is never used (it would publish them). `.lighthouseci/` is already in `.gitignore`.

In `package.json` add these scripts after `"test:e2e"`, and change `engines` (decision 12; `@lhci/cli` needs Node ≥ 22.19):

```json
    "test:lighthouse": "lhci autorun",
    "lighthouse:summary": "node scripts/lighthouse-summary.mjs",
```

```json
  "engines": {
    "node": ">=22.19 <23"
  }
```

- [ ] **Step 4: The CI job**

Append to `.github/workflows/ci.yml`, after the `e2e` job:

```yaml
  lighthouse:
    name: Lighthouse (mobile, simulated 4G)
    if: github.event_name == 'pull_request'
    needs: [e2e]
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    # The build and the pages read the development database; never while another job reseeds it.
    concurrency:
      group: supabase-dev
      cancel-in-progress: false
    env:
      NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }}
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
      - run: pnpm build
      # Uses the Google Chrome that ubuntu-24.04 runners ship.
      - name: Lighthouse CI
        run: pnpm test:lighthouse
      - name: Budget summary
        if: always()
        run: pnpm lighthouse:summary
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: always()
        with:
          name: lighthouse
          path: .lighthouseci/
          retention-days: 7
```

- [ ] **Step 5: Measure once**

```bash
pnpm lint && pnpm typecheck && pnpm test
git add lighthouserc.json scripts/lib/lighthouse.mjs scripts/lib/lighthouse.test.mjs scripts/lighthouse-summary.mjs \
  package.json pnpm-lock.yaml .github/workflows/ci.yml
git commit -m "ci: add Lighthouse CI on mobile with the spec budgets

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
RUN_ID="$(gh run list --branch plan-5/deployment-and-quality --workflow CI --limit 1 --json databaseId --jq '.[0].databaseId')"
gh run view "$RUN_ID" --log | grep -A12 "### Lighthouse"
```

Expected: the job ends green or red, and the table (also in the run's job summary) prints one row per page (3 runs each) plus the budget row. Copy the table into "Execution notes" at the end of this plan. If a page is over a ceiling, that is a performance bug: fix the page (not the budget) before going on, with the `web-perf` and `core-web-vitals` skills.

- [ ] **Step 6: Tune the budgets once**

For each metric, take the **worst page** of the table and compute: worst × 1.2, rounded **up** to the next 100 ms (LCP), 0.01 (CLS) or 50 ms (TBT), or 5 KiB (JS, then × 1024 for bytes). Floors against lab noise: CLS at least 0.02, TBT at least 100 ms. Ceilings: the spec values (2500, 0.05, 200, 153600). The budget is the smaller of the rounded value and the ceiling. Example: a worst LCP of 1,840 ms → 2,208 → **2,300**; a worst JS of 112.4 KiB → 134.9 → 135 KiB → **138,240** bytes.

Write the four results into `lighthouserc.json` (`maxNumericValue`), push, and confirm the job stays green with the tighter numbers:

```bash
git add lighthouserc.json
git commit -m "ci: tune the Lighthouse budgets to the measured base project

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

From now on the budgets do not move. A PR that breaks one fixes the regression. Raising a budget needs the user's explicit decision, recorded in the spec.

- [ ] **Step 7: Document**

In `CLAUDE.md`, under "Commands", after the `pnpm test:e2e` bullet, add:

```markdown
- `pnpm test:lighthouse` and `pnpm lighthouse:summary`: Lighthouse CI (mobile, simulated 4G) with fixed budgets in `lighthouserc.json`. **Runs only in CI**, like the E2E tests.
```

```bash
git add CLAUDE.md
git commit -m "docs: document the Lighthouse CI commands

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 12: Production smoke workflow

The production headers are verified on the real site, not only on `next start` (spec 12, final pass). The read-only E2E files run against `PRODUCTION_URL`: no secrets, no database writes.

**Files:**
- Create: `.github/workflows/production-smoke.yml`
- Modify: `playwright.config.ts`, `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: `e2e/smoke.spec.ts`, `e2e/installable.spec.ts`, `e2e/seo.spec.ts` (task 3), `e2e/observability.spec.ts` (task 9); repository variables `PRODUCTION_URL` and `SUPABASE_PROD_REF` (task 13).
- Produces: `BASE_URL` support in Playwright (no local server when set); the manual workflow "Production smoke".

- [ ] **Step 1: Tighten the smoke test (it must fail without the new headers checks)**

In `e2e/smoke.spec.ts`, replace the first test with:

```ts
test('the root redirects to the town and responds with the security headers', async ({ page }) => {
  const response = await page.goto('/')
  await expect(page).toHaveURL(/\/totoras$/)
  expect(response?.status()).toBe(200)

  const headers = response?.headers() ?? {}
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(headers['content-security-policy']).toContain("object-src 'none'")
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(headers['x-frame-options']).toBe('DENY')
  expect(headers['strict-transport-security']).toContain('max-age=63072000')
  expect(headers['permissions-policy']).toContain('camera=()')
  expect(headers['x-powered-by']).toBeUndefined()

  // next.config.ts builds the CSP from this deployment's NEXT_PUBLIC_SUPABASE_URL, never from a fallback.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  expect(supabaseUrl, 'NEXT_PUBLIC_SUPABASE_URL must be set for the E2E tests').toBeTruthy()
  const origin = new URL(supabaseUrl ?? 'http://invalid').origin
  expect(headers['content-security-policy']).toContain(`connect-src 'self' ${origin} wss://${new URL(origin).host}`)
})
```

The CI `e2e` job sets `NEXT_PUBLIC_SUPABASE_URL` (the same value its build used), so this passes there.

- [ ] **Step 2: `BASE_URL` in Playwright**

Replace `playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
// BASE_URL runs the read-only tests against a deployed site (production smoke) instead of a local build.
const deployedUrl = process.env.BASE_URL
const baseURL = deployedUrl ?? `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'on-first-retry' },
  // Mobile first: the E2E tests run on an emulated phone.
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  webServer: deployedUrl
    ? undefined
    : {
        // Tests run against the production build, as the Next guide recommends.
        command: `pnpm build && pnpm start --port ${PORT}`,
        url: baseURL,
        timeout: 180_000,
        reuseExistingServer: !process.env.CI,
      },
})
```

- [ ] **Step 3: The workflow**

Create `.github/workflows/production-smoke.yml`:

```yaml
name: Production smoke

# Read-only E2E against the production site: headers, CSP, manifest, robots.txt and analytics.
# No secrets and no database writes. Run it after every release (CLAUDE.md, "Release flow").
on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  smoke:
    name: Production smoke
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    env:
      BASE_URL: ${{ vars.PRODUCTION_URL }}
      NEXT_PUBLIC_SUPABASE_URL: https://${{ vars.SUPABASE_PROD_REF }}.supabase.co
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
      - name: Install Chromium
        run: pnpm exec playwright install --with-deps chromium
      - name: Read-only tests against production
        run: pnpm exec playwright test e2e/smoke.spec.ts e2e/installable.spec.ts e2e/seo.spec.ts e2e/observability.spec.ts
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        if: failure()
        with:
          name: production-smoke-report
          path: playwright-report/
          retention-days: 7
```

Review it with `gha-security-review`. Expected: no findings (manual trigger, no secrets, read-only token).

- [ ] **Step 4: Commit and push**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
git add .github/workflows/production-smoke.yml playwright.config.ts e2e/smoke.spec.ts
git commit -m "test(e2e): check HSTS, permissions and the Supabase origin, and add a production smoke workflow

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

Expected: E2E green with the stricter smoke test.

---

### Task 13: Vercel project, previews and the Supabase production project

> **Update (2026-11-29):** there is **no Google OAuth client** (skip step 10 and the Google provider in step 9). Production Auth is **email + password**: email provider on, "Confirm email" on, minimum length 10 with "letters and digits", anonymous sign-ins off, sign-ups open, Site URL the production domain, and the redirect allow list `https://<domain>/auth/confirmar**` (the links carry `?next=`). The **custom SMTP decision is pending** (provider, sender domain): without it, real drivers cannot get the confirmation and recovery emails, and the Spanish templates (`supabase/templates/`) cannot be pushed on the free plan. The development project's settings are code in `supabase/config.jsonc`; production can use the same approach with its own reviewed `config diff`.

Outward-facing setup, mostly **(user)** and **(with confirmation)**. At the end: previews of this PR build on Vercel against development, the keep-alive works on a preview, and the production Supabase project exists, configured and wired into GitHub. Vercel's **Production** variables are deliberately **not** set yet (task 14 relies on the build failing until the database is ready).

**Files:**
- Modify: `.env.db` (local only, never committed: `SUPABASE_PROD_REF`), `CLAUDE.md`, `vercel.ts` (only if step 7 finds a different function identifier)

**Interfaces:**
- Consumes: `vercel.ts` (task 10), the build guard (task 2), `production.yml` (task 6).
- Produces: Vercel project `rumbo` linked to `tonchiserra/rumbo` (production branch `main`, Preview variables = development), production domain (expected `https://rumbo.vercel.app`), Supabase project `rumbo-produccion`, the secret `SUPABASE_PROD_ACCESS_TOKEN`, the variables `SUPABASE_PROD_REF`, `SUPABASE_PROD_PUBLISHABLE_KEY` and `PRODUCTION_URL`.

- [ ] **Step 1 (with confirmation): Install the Vercel CLI**

```bash
df -h / | tail -1
npm install -g vercel@66.6.0
vercel --version
```

Expected: `66.6.0` (Vercel CLI prints it on the first line). Then **(user)** `vercel login` in your own terminal (browser flow) with the Hobby account linked to GitHub.

- [ ] **Step 2: Read the CLI help for the commands this task uses**

```bash
vercel project --help 2>&1 | head -30
vercel link --help 2>&1 | head -30
vercel env add --help 2>&1 | head -40
vercel git --help 2>&1 | head -20
vercel schedules --help 2>&1 | head -40
```

If a flag below differs from the help, follow the help (or the dashboard equivalent) and note it in "Execution notes".

- [ ] **Step 3 (with confirmation): Create and link the project**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
vercel whoami --format json
vercel project add rumbo
vercel link --yes --project rumbo
vercel project inspect --non-interactive
```

Expected: the inspect output shows owner = the user's Hobby account and project `rumbo`; `.vercel/project.json` exists (gitignored). Note the account slug from `whoami`: it is part of the preview URLs.

- [ ] **Step 4 (user): Project settings in the dashboard**

Vercel → project `rumbo` → Settings:
1. Build and Deployment → Node.js Version: **22.x** (also enforced by `engines`).
2. Build and Deployment → Framework Preset: Next.js (detected). Install Command: default (pnpm from the lockfile).
3. Functions → Function Regions shows **gru1** after the first deployment (from `vercel.ts`).
4. General → Vercel Toolbar: **off** for Preview and Production (its script from `vercel.live` would break the static CSP).
5. Deployment Protection: keep **Standard Protection** (previews need a Vercel login; production stays public).

- [ ] **Step 5 (with confirmation): Preview variables (development project)**

```bash
for name in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; do
  printf %s "$(grep "^${name}=" .env.local | cut -d= -f2-)" | vercel env add "$name" preview --yes
done
vercel env ls
```

Expected: both names, environment **Preview** only. `NEXT_PUBLIC_*` variables are always Config type (readable in the dashboard): they are public by design. Do **not** add Production values yet.

- [ ] **Step 6 (user + with confirmation): Connect Git**

**(user)** Install the Vercel GitHub App on the account with access to the `rumbo` repository only (GitHub → Settings → Applications, or the link the dashboard shows). Then:

```bash
vercel git connect https://github.com/tonchiserra/rumbo.git
git commit --allow-empty -m "chore: trigger the first Vercel preview

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

Expected: a "Vercel" status on the PR with a preview URL `https://rumbo-git-plan-5-deployment-and-quality-<account-slug>.vercel.app`. The production branch is `main` (dashboard → Settings → Environments → Production). Nothing is deployed to production yet.

- [ ] **Step 7: Verify the preview (region, function, schedule)**

```bash
gh pr checks | grep -i vercel
vercel ls rumbo
```

Take the newest preview URL from that output and run:

```bash
vercel inspect <the preview URL printed by vercel ls>
vercel schedules list --git-branch plan-5/deployment-and-quality
```

Expected:
- The deployment is `READY`; in the dashboard its Functions/Resources view shows region **gru1** and a function for `/api/keep-alive`.
- The schedule `supabase-keep-alive` exists for the branch, **inactive** (new static schedules start inactive on previews).
- If the build failed with a message about the schedule's `function` not matching any function, find the real identifier and fix `vercel.ts`:

```bash
vercel pull --yes --environment=preview
vercel build
find .vercel/output/functions -name "*.func" -path "*keep-alive*"
rm -rf .vercel/output
```

Use the path printed, relative to `.vercel/output/functions` and without `.func`, as `function` in `vercel.ts`; commit with `fix(ops): use the build output identifier of the keep-alive function` and push.

Then run the keep-alive once on the preview (it pings the development project only, since Preview has no `KEEP_ALIVE_DEV_*` variables):

```bash
vercel schedules invoke supabase-keep-alive --git-branch plan-5/deployment-and-quality
vercel schedules executions list supabase-keep-alive --git-branch plan-5/deployment-and-quality
```

Expected: one execution with a successful (`200`) outcome. In the deployment's runtime logs: `{"schedule":"supabase-keep-alive",…,"results":[{"name":"deployment","ok":true,"status":200}]}`.

- [ ] **Step 8 (user): Development project additions**

Supabase → `rumbo-desarrollo` → Authentication → URL Configuration → Redirect URLs: add `https://*-<account-slug>.vercel.app/**` (the pattern Supabase recommends for Vercel previews; `<account-slug>` is the slug from step 3), so Google sign-in works on previews.

- [ ] **Step 9 (user): Create the production Supabase project**

Supabase, org "Tonchi - Totoras" (this takes the org's second free slot):
1. New project `rumbo-produccion`, region **South America (São Paulo) sa-east-1**. Generate a strong database password and keep it **only** in your password manager (CI does not need it).
2. Integrations → Data API → Settings: new tables are **not** exposed automatically (enforced for every project since 2026-10-30; confirm).
3. Database → Settings → SSL Configuration: **Enforce SSL on incoming connections**.
4. Authentication → Sign In / Providers:
   - **Email: disabled** (no password sign-in, no magic links; spec 9.1).
   - Phone: disabled. **Anonymous sign-ins: disabled.** Manual linking: disabled.
   - "Allow new users to sign up": **enabled** (drivers register with Google).
   - **Google: enabled**, with the production OAuth client from step 10.
5. Authentication → URL Configuration:
   - Site URL: `https://rumbo.vercel.app`
   - Redirect URLs: `https://rumbo.vercel.app/auth/callback` if plan 3's `signInWithOAuth` passes a `redirectTo` without a query string; if it adds one (for example `?volver=`), use `https://rumbo.vercel.app/auth/callback**` instead (`**` matches any characters, still on our own origin and path). No wildcards for other hosts in production.
6. Copy the project ref (20 letters, from the dashboard URL) into the local `.env.db` as `SUPABASE_PROD_REF=` (the dev scripts start refusing it immediately).

- [ ] **Step 10 (user): Google OAuth client for production**

Google Cloud Console, the project plan 3 used:
1. APIs & Services → Credentials → Create OAuth client ID → Web application, name `Rumbo (producción)`.
2. Authorized JavaScript origins: `https://rumbo.vercel.app`.
3. Authorized redirect URIs: `https://<production ref>.supabase.co/auth/v1/callback`.
4. Paste the client ID and secret into Supabase (step 9.4). The secret lives only in Supabase.
5. OAuth consent screen (Branding / Audience): app name **Rumbo**, user support email, publishing status **In production** (in "Testing" only listed test users can sign in). Scopes: only `openid`, `email`, `profile` (non-sensitive, no verification review needed).

- [ ] **Step 11 (user + with confirmation): Wire production into GitHub**

**(user)** Supabase → Account → Access Tokens → generate a **scoped** token `rumbo-ci-prod`, limited to the project **`rumbo-produccion` only**, with: Database (Read-write), Advisors (Read), Connection Pooling (Read), Projects (Read). In your own terminal:

```bash
gh secret set SUPABASE_PROD_ACCESS_TOKEN --repo tonchiserra/rumbo
```

**(with confirmation)** The public values:

```bash
cd /Users/tonchi/Desktop/Projects/transporte
PROD_REF="$(grep '^SUPABASE_PROD_REF=' .env.db | cut -d= -f2-)"
printf %s "$PROD_REF" | gh variable set SUPABASE_PROD_REF
printf %s "https://rumbo.vercel.app" | gh variable set PRODUCTION_URL
pnpm exec supabase projects api-keys --remote="$PROD_REF" -o json --agent no \
  | node --input-type=module -e "import { pickPublishableKey } from './scripts/lib/keys.mjs'; let s = ''; process.stdin.on('data', (d) => (s += d)).on('end', () => process.stdout.write(pickPublishableKey(JSON.parse(s))))" \
  | gh variable set SUPABASE_PROD_PUBLISHABLE_KEY
gh variable list
gh secret list
```

Expected: variables `PRODUCTION_URL`, `SUPABASE_PROD_PUBLISHABLE_KEY` and `SUPABASE_PROD_REF`; secret `SUPABASE_PROD_ACCESS_TOKEN`. (`projects api-keys` is a read; the publishable key is public. Nothing is printed.)

Check the dev guard locally: it must refuse the production ref, and the dev scripts must keep working:

```bash
node --env-file=.env.db --input-type=module -e "import { readDevTarget } from './scripts/lib/dev-target.mjs'; readDevTarget({ ...process.env, SUPABASE_DEV_REF: process.env.SUPABASE_PROD_REF })" 2>&1 | grep -o "cannot be the production project"
pnpm db:verify
```

Expected: `cannot be the production project`, then `10/10 checks passed.` against development.

- [ ] **Step 12: Document the release flow**

In `CLAUDE.md`, add a section after "Commands":

```markdown
## Deployment

- Vercel project `rumbo` (Hobby, functions in `gru1`, `vercel.ts`). Previews per PR use the development Supabase project; production deploys from `main` and uses `rumbo-produccion`. Vercel CLI 66.6.0 installed globally; `.vercel/` is gitignored.
- **Release flow:**
  1. Merge the PR into `main`. Vercel builds production and holds it (Deployment Checks).
  2. `gh workflow run production.yml --ref main` and `gh run watch`: migrations, read-only checks, Auth check, advisors.
  3. When "Migrate production" passes, Vercel assigns the production domain.
  4. `gh workflow run production-smoke.yml --ref main`.
- Migrations follow expand/contract: each one keeps the deployed app working (a rollback or Force Promote skips the hold).
```

```bash
git add CLAUDE.md
git commit -m "docs: document the Vercel deployment and the release flow

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push && gh pr checks --watch
```

- [ ] **Step 13: Get PR 1 ready**

```bash
gh pr ready
gh pr checks --watch
```

Expected: every check green (quality, database, E2E, Lighthouse, Vercel preview). The user reviews the PR. Do not merge it: task 14 starts with the user's merge.

---

### Task 14: First release

The order matters: the production build fails (build guard) until the database is migrated, the reference data exists and the Vercel Production variables are set. Nothing broken ever goes live.

**Files:** none (outward-facing setup). Record results in "Execution notes".

**Interfaces:**
- Consumes: everything from tasks 1 to 13.
- Produces: `https://rumbo.vercel.app` live on `rumbo-produccion`, Deployment Checks requiring "Migrate production", the first admin, the keep-alive active in production, Web Analytics and Speed Insights collecting.

- [ ] **Step 1 (user): Merge PR 1**

The user merges PR 1 into `main`. Vercel starts a production build, which **fails** with `Invalid or missing environment variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. That is expected.

```bash
cd /Users/tonchi/Desktop/Projects/transporte
git switch main && git pull --ff-only
gh run list --branch main --limit 3
```

- [ ] **Step 2 (with confirmation): Migrate production**

```bash
gh workflow run production.yml --ref main
sleep 5
gh run watch "$(gh run list --workflow production.yml --limit 1 --json databaseId --jq '.[0].databaseId')"
gh run view --log "$(gh run list --workflow production.yml --limit 1 --json databaseId --jq '.[0].databaseId')" | grep -E "\.sql|Finished supabase db push|✓|✗|Advisors|checks passed|No unexpected"
```

Expected:
- Dry run: every file of `supabase/migrations/` (from `base_schema` to `index_composite_foreign_keys`, plus plans 3 and 4's) is listed as pending.
- `Finished supabase db push.`
- `10/10 checks passed.` (the reset of API role grants holds in production).
- `✓ Auth: Google only, no password sign-in, no anonymous sign-ins, sign-ups open.`
- `No unexpected WARN or ERROR findings.`

If `db push` asks for a database password, stop and tell the user: the token path is not available in this CLI version and the decision (adding a password secret) is theirs. If the Auth check fails, fix the dashboard setting it names (task 13, step 9) and dispatch again.

- [ ] **Step 3 (user): Reference data**

Supabase → `rumbo-produccion` → SQL Editor: paste and run `supabase/production/bootstrap.sql`. Expected last result: `towns = 1`, `services = 7`.

- [ ] **Step 4 (user): Enable Web Analytics and Speed Insights**

Vercel → `rumbo` → Analytics → Enable; Speed Insights → Enable. (They only collect once a production deployment with the components is live.)

- [ ] **Step 5 (with confirmation): Production variables**

```bash
PROD_REF="$(grep '^SUPABASE_PROD_REF=' .env.db | cut -d= -f2-)"
printf %s "https://${PROD_REF}.supabase.co" | vercel env add NEXT_PUBLIC_SUPABASE_URL production --yes
pnpm exec supabase projects api-keys --remote="$PROD_REF" -o json --agent no \
  | node --input-type=module -e "import { pickPublishableKey } from './scripts/lib/keys.mjs'; let s = ''; process.stdin.on('data', (d) => (s += d)).on('end', () => process.stdout.write(pickPublishableKey(JSON.parse(s))))" \
  | vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY production --yes
printf %s "$(grep '^NEXT_PUBLIC_SUPABASE_URL=' .env.local | cut -d= -f2-)" | vercel env add KEEP_ALIVE_DEV_SUPABASE_URL production --type config --yes
printf %s "$(grep '^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=' .env.local | cut -d= -f2-)" | vercel env add KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY production --type config --yes
vercel env ls production
```

Expected: four Production variables; `NEXT_PUBLIC_SUPABASE_URL` contains the **production** ref (check in the dashboard, not by printing it here).

- [ ] **Step 6 (with confirmation): Deploy production**

Redeploy the failed production deployment of `main` (same commit, now with variables):

```bash
vercel ls rumbo --prod
vercel redeploy <the URL of the failed production deployment printed above>
```

(Dashboard alternative: Deployments → the failed `main` deployment → Redeploy. Check `vercel redeploy --help` first.) Expected: `READY`, aliased to `https://rumbo.vercel.app`. If Vercel assigned another domain, update `PRODUCTION_URL` (`gh variable set PRODUCTION_URL`), the Supabase Site URL and Redirect URLs, and the Google client's JavaScript origin.

- [ ] **Step 7 (user): Deployment Checks**

Vercel → `rumbo` → Settings → Build and Deployment → Deployment Checks → Add Checks → GitHub → select **"Migrate production"**. Confirm Settings → Environments → Production keeps automatic aliasing on. From now on every production deployment waits for that check on its commit.

- [ ] **Step 8: Verify production**

```bash
curl -sSI https://rumbo.vercel.app/totoras | grep -i -E "^(content-security-policy|strict-transport-security|x-content-type-options|x-frame-options|referrer-policy|permissions-policy|x-powered-by):"
curl -s https://rumbo.vercel.app/robots.txt | head -3
curl -s -o /dev/null -w "keep-alive public POST: %{http_code}\n" -X POST https://rumbo.vercel.app/api/keep-alive
gh workflow run production-smoke.yml --ref main && sleep 5 && \
  gh run watch "$(gh run list --workflow production-smoke.yml --limit 1 --json databaseId --jq '.[0].databaseId')"
```

Expected:
- Six security headers, no `x-powered-by`. The CSP's `connect-src` and `img-src` name the **production** Supabase origin (the ref is public, it is in every page's JavaScript).
- `robots.txt` as in task 3.
- The keep-alive POST answers **404** (private function, not routed). If it answers **400**, the route is public but rejects non-schedule requests; it only performs two anonymous reads, so record it in "Execution notes" and tell the user instead of adding a secret.
- "Production smoke" green: smoke (headers, CSP with the production origin, no CSP violations), installable, robots and observability (2 Vercel scripts).

- [ ] **Step 9: Keep-alive in production**

```bash
vercel schedules list
vercel schedules invoke supabase-keep-alive
vercel schedules executions list supabase-keep-alive --since 1d
```

Expected: `supabase-keep-alive` **active** in production, next run at 09:00 Argentina time; the invoked execution succeeds, and the runtime log shows `"results":[{"name":"deployment","ok":true,"status":200},{"name":"development","ok":true,"status":200}]`. Eight days later, confirm in both Supabase dashboards that neither project was paused (open question 8).

- [ ] **Step 10 (user): First admin**

1. On a phone, open `https://rumbo.vercel.app/ingresar` and sign in with Google (your account). You land on `/registro` (no driver profile yet).
2. Supabase → `rumbo-produccion` → SQL Editor: run `supabase/production/first-admin.sql`. Expected: one row with your email and `admin`.
3. Sign out and in again: you land on `/admin/conductores`.

- [ ] **Step 11: Record**

Fill in "Execution notes" at the end of this plan: production domain, dates, migrations applied, Lighthouse budgets, keep-alive status, anything that differed from this plan. Commit it in task 15.

---

### Task 15: Final pass: CSP, firewall, security review and launch checklist

Branch `plan-5/final-pass` (PR 2). Its merge is also the first real run of the release flow with the Deployment Check hold.

**Files:**
- Create: `docs/launch-checklist.md`
- Modify: `src/lib/config/security.ts` and `src/lib/config/security.test.ts` (only if step 2 finds a violation), this plan (notes and roadmap), `docs/superpowers/plans/2026-11-29-plan-1-fundaciones.md` and `docs/superpowers/plans/2026-11-29-plan-2-sitio-publico.md` (roadmap rows), any file a security finding requires

**Interfaces:**
- Consumes: the live production site, `production.yml`, `production-smoke.yml`.
- Produces: the launch checklist the user follows before showing Rumbo to the town authorities.

- [ ] **Step 1: Branch**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
git switch main && git pull --ff-only
git switch -c plan-5/final-pass
```

- [ ] **Step 2: CSP review on production**

With the `chrome-devtools` MCP (emulating a phone), open each URL on `https://rumbo.vercel.app` and read the console for `Content Security Policy` messages: `/totoras`, `/totoras/guardias`, `/totoras/conductores`, `/totoras/conductores/<a real slug once a driver exists>`, `/totoras/viajes`, `/totoras/tarifas`, `/ingresar` (start the Google sign-in and complete it), `/panel` and `/admin/conductores` (signed in as the admin). Check too: Realtime connects (`wss://<production ref>.supabase.co`), driver photos load from Supabase Storage, the Analytics and Speed Insights scripts load from `/_vercel/…`, and nothing loads from `vercel.live`.

Expected: no violations. **Only if** the console shows a `form-action` violation during Google sign-in (the browser checks `form-action` on every redirect after a form POST: our origin → Supabase → Google), apply this change with its test:

In `src/lib/config/security.test.ts`, add inside `describe('buildCsp', …)`:

```ts
  it('lets the sign-in form redirect to Supabase Auth and Google', () => {
    const csp = buildCsp({ supabaseUrl: 'https://abcd.supabase.co', development: false })
    expect(csp).toContain("form-action 'self' https://abcd.supabase.co https://accounts.google.com")
  })
```

Run `pnpm test src/lib/config/security.test.ts` (FAIL), then in `src/lib/config/security.ts` change the directive to:

```ts
    // The Google sign-in form POST redirects to Supabase Auth and then to Google.
    'form-action': ["'self'", supabase.origin, 'https://accounts.google.com'],
```

The existing assertion `expect(csp).toContain("form-action 'self'")` stays true (it is a prefix). Rerun until green and commit with `fix(security): allow the OAuth redirects in form-action`.

Record what you checked and the result in "Execution notes". The static CSP itself stays (user decision); no `upgrade-insecure-requests` (decision 14).

- [ ] **Step 3: Default firewall**

```bash
vercel firewall status
```

Expected: system mitigations (DDoS) on, Attack Challenge Mode off, no custom rules and no IP blocks (spec 12: default configuration). If the command is not available on Hobby, check the dashboard's Firewall tab and record what it shows.

- [ ] **Step 4: Security review**

1. Load `security-review` and review the codebase with emphasis on what plans 3 to 5 added: `src/app/` (Server Actions, `proxy.ts`, `/auth/callback`, `?volver=` handling, `/api/keep-alive`), `src/lib/` (session, validation, Supabase clients), `scripts/` (dev-only guards and `production.mjs`), `supabase/migrations/` and `supabase/checks/`.
2. Load `gha-security-review` and review `.github/workflows/*.yml` and `.github/dependabot.yml` together.
3. Static checks:

```bash
grep -rn "SUPABASE_PROD_ACCESS_TOKEN" .github/ scripts/ | grep -v "production.yml"
grep -rn -E "sb_secret_|service_role|SUPABASE_SECRET" src/ scripts/ | grep -v "\.test\."
git ls-files | grep -E "^\.env(\.local|\.db)?$|^\.vercel/"
```

Expected: all three print nothing. (`scripts/lib/keys.test.mjs` mentions `sb_secret_` on purpose, to prove the secret key is never picked; the tracked `.env.example` and `.env.db.example` do not match the last pattern.)
4. Production advisors: the last "Production database" run shows `No unexpected WARN or ERROR findings.`
5. Artifacts: if plan 3's `signIn` types `E2E_PASSWORD` into the form, Playwright traces on retries contain it. They are private and kept 7 days; record it as an accepted, development-only risk.

For every HIGH or MEDIUM finding: write a failing test, fix it, run `pnpm lint && pnpm typecheck && pnpm test`, and commit `fix(security): <what>` with the Co-Authored-By trailer. List every finding (fixed or accepted with its reason) in "Execution notes".

- [ ] **Step 5: Launch checklist**

Create `docs/launch-checklist.md`:

```markdown
# Launch checklist: showing Rumbo to the Totoras authorities

Go through it top to bottom on the production site (`https://rumbo.vercel.app`) the week before the meeting. Spanish quotes are the UI as people see it.

## Platform

- [ ] The last "Production database" run is green (migrations, `10/10 checks passed.`, Auth check, advisors) and the last "Production smoke" run is green.
- [ ] `https://rumbo.vercel.app/totoras` loads on a phone over mobile data in under 3 seconds.
- [ ] Vercel → Schedules: `supabase-keep-alive` ran successfully on each of the last 7 days. Neither Supabase project shows a pause warning.
- [ ] Vercel → Analytics and Speed Insights show data. Speed Insights usage is under 50% of 10,000 events per 30 days; if not, lower `sampleRate` in `src/app/layout.tsx`.
- [ ] Vercel → Deployments: the current production deployment passed the "Migrate production" Deployment Check.
- [ ] Dependabot: no open security alert (GitHub → Security).
- [ ] Supabase `rumbo-produccion`: Database → Backups shows what the free plan keeps; decide whether that is enough before real data grows (plan 5, open question 10).

## Accounts and access

- [ ] Only your Google account is admin: run `select u.email, p.role from public.profiles p join auth.users u on u.id = p.id where p.role = 'admin';` in the production SQL editor.
- [ ] Google sign-in works on a phone that never signed in before, and the Google consent screen shows "Rumbo" with your support email.
- [ ] Password sign-in is rejected (the "Production database" Auth check proves it).

## Real data (only with consent, spec 8.5 and 15)

- [ ] Destinations and the base fare of Totoras are loaded (`/admin/tarifas`), each fare "Actualizado hoy".
- [ ] The duty shift grid of the current and the next month is loaded (`/admin/guardias`) and matches the official schedule.
- [ ] Every visible driver gave consent: either claimed their invitation or the admin recorded it. Nobody from the Instagram calendar is visible without it.
- [ ] Every visible driver's phone and WhatsApp links work (call one, message one).
- [ ] At least one shared ride is published, if a driver offers one ("Viajes compartidos").

## On the phone, as a passenger

- [ ] "De guardia ahora" shows the right driver for the current shift, with "Llamar" and "WhatsApp".
- [ ] A driver taps "Estoy disponible" and appears in "Disponibles ahora" on another phone without reloading; "Ya no estoy disponible" removes them.
- [ ] Booking a shared ride opens WhatsApp with "Hola {nombre}, quiero reservar {n} lugar(es) para el viaje a {destino} del {fecha} a las {hora}."
- [ ] "Agregar a la pantalla de inicio" (Android) and "Agregar a inicio" (iOS) install the app with the Rumbo icon.
- [ ] With the phone in dark mode and with large text, every page stays readable.

## What to say about the platform

- [ ] Rumbo runs on free plans meant for personal, non-commercial projects (Vercel Hobby, Supabase Free). If the municipality adopts or operates it, it moves to paid plans or another account (Vercel Pro and Supabase Pro, roughly USD 45 per month in total) before that happens.
- [ ] No passenger data is stored. Drivers only publish what they accepted.
- [ ] Web Analytics counts visits without cookies.
```

- [ ] **Step 6: Close the plan**

1. In this file, fill in "Execution notes" (task 14's records, the Lighthouse table and budgets, steps 2 to 4 of this task).
2. In `docs/superpowers/plans/2026-11-29-plan-1-fundaciones.md` and `docs/superpowers/plans/2026-11-29-plan-2-sitio-publico.md`, set the plan 5 row of the roadmap to **Completado (<date>)** (their tables are in Spanish; only that cell changes).
3. Run everything:

```bash
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm test
pnpm db:test && pnpm db:verify && pnpm db:advisors
git status --short
```

Expected: all green; `git status` lists only the files of this task.

- [ ] **Step 7 (with confirmation): Commit, PR 2 and the release flow**

```bash
git add docs/launch-checklist.md docs/superpowers/plans/ CLAUDE.md
git commit -m "docs: add the launch checklist and close plan 5

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -u origin plan-5/final-pass
gh pr create --base main --title "Plan 5: final pass" --body "$(cat <<'EOF'
CSP and headers verified in production, default firewall, security review and the launch checklist (plan 5, task 15).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
gh pr checks --watch
```

After the user merges it, follow the release flow and record what happens:
1. Vercel → Deployments: the new production deployment shows **waiting for checks** and `https://rumbo.vercel.app` still serves the previous deployment. If Vercel assigns the domain without waiting, record it: the hold does not apply to the `*.vercel.app` domain on this plan, and expand/contract migrations are the only protection (tell the user).
2. `gh workflow run production.yml --ref main`, watch it green; the deployment is promoted.
3. `gh workflow run production-smoke.yml --ref main`, green.

---

## Open questions for the user

1. **Production domain.** Is `https://rumbo.vercel.app` acceptable until a custom domain is chosen? If `rumbo` is taken on vercel.app, Vercel assigns something like `rumbo-<suffix>.vercel.app`; tasks 13 to 15 use whatever it assigns.
2. **GitHub plan (deviation from the request).** Environments with required approval do not exist for private repositories on GitHub Free or Pro (only public repos or Enterprise); Free has no environment secrets at all. This plan uses a manual `workflow_dispatch` on `main` as the approval and a repository secret holding a production-scoped token. Options: (a) keep that; (b) GitHub Pro (USD 4/month): environment secrets restricted to `main`, still a manual dispatch; (c) make the repo public: required reviewers and environments for free, but the code becomes public. Which one?
3. **Release friction.** Every production release waits for you to dispatch "Production database", even when a PR has no migrations. Acceptable, or do you prefer migrations to run automatically on every merge (no approval)?
4. **Dependabot secrets.** Dependabot PRs get the development database URL and the E2E password (fake data only, no access token), so they run pgTAP and E2E. Agree, or skip the database jobs for Dependabot (and test its PRs by hand)?
5. **Extra Supabase account (spec 15).** Both projects live in the account created to get around the 2-free-projects limit, a gray area of Supabase's terms. Do you keep it, or move the org to someone else's account and join it as Developer, before showing the app officially?
6. **Vercel Hobby (spec 15).** Hobby is for personal, non-commercial use. If the municipality adopts, funds or operates Rumbo, it has to move to Vercel Pro (about USD 20/month) or another host, and Supabase Pro (about USD 25/month) becomes advisable. Who would own those accounts?
7. **Google consent screen.** It will show "Rumbo" and a support email. Which Google account owns the Cloud project and which email is shown to drivers?
8. **Keep-alive assumption.** The daily anonymous read is assumed to count as activity for Supabase's 7-day pause. Task 14 checks it after 8 days; if a project still pauses, the options are a heavier ping or Supabase Pro.
9. **Field INP.** Lighthouse measures TBT, not INP, and Speed Insights' free tier only shows the Real Experience Score. Real INP data needs Speed Insights Plus (Vercel Pro). Is the lab proxy enough for the MVP?
10. **Production backups.** The free plan's backups are limited and this plan never dumps production from the Mac (the production rule). Before real data grows, decide: accept the risk, export from the dashboard by hand from time to time, or Supabase Pro.
11. **Previews.** Previews stay behind Vercel login (Standard Protection). If you want to share a preview with someone (for example, the authorities before launch), it needs a shareable link or protection off for that deployment.

## Execution notes

(Filled in while executing: production domain, migration list applied to production, Lighthouse measurements and final budgets, keep-alive results, Deployment Check behavior, CSP review, firewall status, security findings and how each was handled, and every deviation from this plan.)
