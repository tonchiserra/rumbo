# Plan 3: Sign-in and driver dashboard (implementation)

> **Update (2026-11-29):** sign-in is native Supabase **email + password**, not Google (user decision, spec 9.1). Tasks 5 and 6 are replaced by what the section "Update (2026-11-29)" right before task 5 describes; read it first. Everything below that still mentions Google, `signInWithGoogle`, `GoogleSignIn`, `/auth/callback` or the `rumbo-return-to` cookie follows that section instead.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Before writing Next.js code, read the guide named in the task under `node_modules/next/dist/docs/` (`AGENTS.md`). Before touching SQL, load the `supabase` and `supabase-postgres-best-practices` skills.

**Goal:** drivers sign in with email and password, self-register or claim the profile the admin created for them, and run their own dashboard: availability, profile and photo, fares, shared rides and duty shifts. Every change shows on the public site right away.

**Architecture:**
- Supabase Auth with email + password (update before task 5). The sign-in is a Server Action (`signInWithEmail`) that redirects by case (spec 6); the email links (account confirmation, password recovery) come back to the route handler `/auth/confirmar`. *(Originally: Google OAuth with PKCE and `/auth/callback`.)*
- Session cookies are **httpOnly** (spec 5). The browser never holds a session, so every authenticated read and write happens on the server: Server Components under `<Suspense>`, Server Actions, and the callback. The browser client stays anonymous (Realtime only).
- `src/proxy.ts` only refreshes the session, with the contract's narrow `matcher`. Authorization lives in `src/lib/auth/` (`requireUser`, `requireAdmin`, `requireDriver`, `driverForAction`), checked again in every page and Server Action, on top of RLS.
- Server Actions validate with Zod (`src/lib/validation/`), return `ActionResult` (`src/lib/actions/result.ts`) and invalidate only the affected tags with `updateTag` (`src/lib/actions/invalidate.ts`). Their re-render ships in the same response, so the dashboard and the public site show the change at once.
- Dashboard reads use the session client and are never cached (`src/lib/data/panel.ts`). Public data the dashboard needs (destinations, base fares, duty shifts, services) comes from the cached readers of plan 2.

**Tech Stack:** next 16.4.6 (App Router, Cache Components, Partial Prefetching), react 19.3.0, @supabase/ssr 0.12.7, @supabase/supabase-js 2.119.2, zod 4.6.7, Tailwind CSS 4.3.3, Vitest 5.1.2, pgTAP (own runner), Playwright 1.65.1 + @axe-core/playwright 4.14.1. **No new dependencies.**

**Spec:** `docs/superpowers/specs/2026-11-29-rumbo-mvp-design.md` (sections 5, 6, 8.2, 8.4, 8.5, 8.6, 9, 10, 11, 12 and 13).
**Binding contract:** `docs/superpowers/plans/contracts-plans-3-and-4.md`. This plan creates exactly those interfaces; additions are listed under "Proposed contract changes".
**Previous plan:** `docs/superpowers/plans/2026-11-29-plan-2-sitio-publico.md` (historical, Spanish names: map them with `docs/glossary.md`). The source of truth is the code.

## Plan roadmap

| Plan | Content | Status |
|---|---|---|
| 1. Foundations | Tooling, database with RLS and pgTAP, domain, Supabase clients, headers | Done |
| 2. Public site | Public pages, Realtime, installable app | Code done; draft PR #1 (`plan-2/sitio-publico`) with CI |
| **3. Sign-in and driver dashboard** | This document | To do |
| 4. Admin | Drivers, invitations, duty shift grid, destinations and base fare | Written in parallel, consumes the contract |
| 5. Deployment and quality | Vercel, production Supabase, Lighthouse CI, keep-alive | Last |

## Global Constraints

Every task's requirements include this section.

- **Language:** code, identifiers, file names, comments, test names and commit messages in English (Conventional Commits). Only what the end user sees is in rioplatense Spanish: UI copy, page titles, user-facing error and validation messages, and user-visible URLs (`/ingresar`, `/registro`, `/reclamar/[token]`, `/panel/...`, `?volver=`, `?duplicar=`). Route parameters and internal routes are English (`[token]`, `/auth/callback`). Names follow `docs/glossary.md`.
- **Versions:** pinned (`pnpm add -E` if anything is ever added; this plan adds nothing). TypeScript stays at `6.0.3`.
- **Supabase in the cloud only:** never local Supabase or Docker. The `pnpm db:*` scripts only talk to the development project (`rumbo-desarrollo`, ref `ejjgrdyhofrtdidqnjfp`). Production never gets seed data, test users or pgTAP.
- **Secrets:** they live in `.env.db` and `.env.local` (gitignored). Never print or copy them; pipe them when needed. The Supabase secret key is never used. The app only knows the URL and the publishable key.
- **Explicit privileges:** every new table or function needs explicit GRANTs, RLS and pgTAP tests (hosted defaults are revoked by `reset_api_role_grants`). `SECURITY DEFINER` functions: `set search_path = ''` and `GRANT EXECUTE` per role. This plan adds no table and no RPC, only a trigger function in `private`.
- **E2E only in CI:** there are no browsers on this Mac on purpose. Never run `playwright install`. Every task is verified locally with `pnpm lint`, `pnpm typecheck`, `pnpm test` and, for routes, `pnpm build` + `pnpm start` + `curl`; the E2E run in GitHub Actions (`.github/workflows/ci.yml`: `quality`, `database`, `e2e`) after `git push`, watched with `gh pr checks --watch`. The `database` job also applies pending migrations to the development project and the `e2e` job reloads the seed.
- **Next 16.4.6 with Cache Components:** `cookies()`, `params` and `searchParams` are read inside `<Suspense>`; there is no `dynamicParams` and no `runtime`; never `export const instant = false` to hide a prerender error. `updateTag` only in Server Actions. `redirect()` and `notFound()` throw: never inside `try`.
- **Authentication:** verify with `auth.getClaims()`, never `getSession()`. The role comes from `public.profiles`, never from `user_metadata`. Layouts do not authorize (they do not re-render on navigation): each page and each Server Action checks again.
- **Caching:** `'use cache'` only with `createPublicSupabaseClient()`. Dashboard reads are never cached, and an invitation token never ends up in a cache key or tag.
- **Anonymous reads of `drivers`:** list columns (`src/lib/data/columns.ts`), never `select('*')`.
- **React lint (`eslint-plugin-react-hooks` 7):** never read the time (`Date.now()`, `new Date()` without arguments) while rendering a Client Component, and never call `setState` synchronously in an effect body (callbacks and timers are fine). Server Components get the time from `serverNow()` inside `<Suspense>`.
- **Data:** fake data only in development.
- **Styles:** provisional tokens (`bg-background`, `text-foreground`, `accent`) until `/design`. Spend effort on structure, accessibility and states, not on final styling.
- **Accessibility:** WCAG 2.2 AA, checked with axe. Touch targets of at least 44 px (`h-11`/`min-h-11`). Each `<section>` has `aria-labelledby`. Errors are linked with `aria-describedby`.

## Decisions of this plan

1. **httpOnly session cookies (spec 5).** `@supabase/ssr` defaults to `httpOnly: false` so a browser client can read the session. This plan sets `httpOnly: true` (plus `SameSite=Lax`, and `Secure` in production) in one place (`SESSION_COOKIE_OPTIONS`) used by the server client and the proxy. Consequence: nothing authenticated runs in the browser. The photo is resized in the browser but uploaded by a Server Action, so `serverActions.bodySizeLimit` goes to `2.1mb` (the 2 MB bucket limit plus multipart overhead).
2. *(Superseded: OAuth only. With email + password the return path is a hidden form field, checked again with `safeReturnPath`.)* **The return path travels in a cookie.** `/ingresar?volver=/reclamar/<token>` stores the path in a 10-minute httpOnly cookie scoped to `/auth/callback`. The OAuth `redirectTo` is always `<origin>/auth/callback`, without a query string, so the Supabase allow list can be exact in production, and the invitation token is not sent to Supabase or Google.
3. *(Superseded in part: sign-in is still a Server Action form, but it posts to the app only, so CSP `form-action` stays `'self'`.)* **Sign-in is a Server Action form.** The server client stores the PKCE code verifier in a cookie, which only a Server Action or a route handler can set. A form submitted before hydration gets a 303 to Supabase and then Google, and CSP `form-action` also applies to those redirects, so `form-action` adds the Supabase origin and `https://accounts.google.com` (spec 12 lists `form-action 'self'`).
4. **The proxy only refreshes.** It calls `getClaims()` and copies the cookies and the cache headers that `@supabase/ssr` asks for. It never redirects. Its matcher is exactly the contract's list, so public pages never read cookies and stay cacheable.
5. **Post-sign-in redirect by case** (`postSignInPath`): a safe `?volver=` wins; otherwise admin → `/admin/conductores`, driver with a profile → `/panel`, anyone else → `/registro`. `/ingresar` applies the same rule when the user is already signed in.
6. **Self-registration in the default town.** While there is a single town, `/registro` registers in `DEFAULT_TOWN`. The server builds the slug with `slugify` + `slugCandidates`. A driver only sees the slugs of visible drivers (RLS), so on a `drivers_slug_unique` conflict it tries the next candidate (up to 5).
7. **Availability:** only an `active` and `visible` driver can mark themselves available (a pending or hidden one would not show anyway). The 12-hour maximum (spec 8.2) is also enforced in the database with a trigger, because a signed-in driver could call the Data API directly. "Ya no estoy disponible" deletes the row.
8. **Forms.** Long forms (registration, profile, fares, publishing rides) submit from `onSubmit` through `useFormAction`: React resets a `<form action>` after every submission, even when the action returns a validation error, and the driver would lose what they typed. Short forms (sign-in, claim, availability, seats, cancel) use `<form action>` with progressive enhancement. Optimistic updates (`useOptimistic`) are set inside the `useActionState` action, so they last until the server answers and roll back on their own when `ok` is `false`.
9. **Photo:** the picked original is checked by type (JPG, PNG, WebP) and size (up to 20 MB, because phone photos weigh 3 to 8 MB); the browser crops it to a centered square, shrinks it to 512 px at most and encodes it as WebP (JPEG if the browser cannot encode WebP); the server checks the result again (WebP or JPEG, at most 2 MB) and uploads it to `driver-photos/{driver_id}/{uuid}.webp`. Each upload is a new path (no CDN invalidation needed) and the previous photo is deleted.
10. **Fares:** only the rows that changed are written, so "actualizado hace X días" (spec 8.3) keeps its meaning when the driver saves the form after changing one price. An empty price deletes the own fare and the reference fare shows again.
11. **Shared rides:** the publish form offers today and the next 13 days (in the town's time zone); one row per chosen date. "Duplicar" is a link to `/panel/viajes?duplicar=<id>`, which prefills the form on the server. Past rides stay listed for 14 days so they can be duplicated. Cancelling asks for confirmation in a native `<dialog>`.
12. *(Updated: password sign-in is the sign-in for everyone now; E2E also signs in through the `/ingresar` form.)* **E2E without Google.** Password sign-in is enabled only in the development project (spec 9.1). `signIn()` signs in a seeded test user with `@supabase/ssr` itself, which encodes the session cookies exactly as the app expects, and hands them to the browser. Onboarding fixtures (reset a test user, create an invitation) go through `scripts/e2e-fixtures.mjs`, like `scripts/e2e-availability.mjs` in plan 2. The seed gets a tenth fake driver, Julián Ríos (hidden, unclaimed), for the invitation flow.
13. **Driver states in the dashboard:** a `pending` driver sees "Tu perfil está en revisión" and can already fill their data, fares and rides (nothing is public until approval). A `suspended` driver sees the notice and every form is disabled (RLS blocks the writes anyway). An `active` but hidden driver sees "Tu perfil no está publicado".
14. **Sign-out** uses `scope: 'local'`: it closes this device only.

## Before you start

```bash
cd /Users/tonchi/Desktop/Projects/transporte
df -h / | tail -1
git switch plan-2/sitio-publico && git pull --ff-only
git switch -c plan-3/auth-and-dashboard
git add docs/superpowers/plans/2026-11-29-plan-3-auth-and-driver-dashboard.md
git commit -m "docs: add plan 3 (sign-in and driver dashboard)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- Keep at least 10 GB free: every `pnpm build` writes to `.next/`.
- Plan 3 starts from `plan-2/sitio-publico` because plan 2 (draft PR #1) is not merged into `main` yet. If it is merged by then, start from an up-to-date `main` instead.
- **Ask the user once, before the first push, for authorization** to push `plan-3/auth-and-dashboard` and open its draft PR. Then:

```bash
git push -u origin plan-3/auth-and-dashboard
gh pr create --draft --base plan-2/sitio-publico --title "Plan 3: sign-in and driver dashboard" --body "$(cat <<'EOF'
Implements plan 3 (docs/superpowers/plans/2026-11-29-plan-3-auth-and-driver-dashboard.md): Google sign-in, self-registration, invitation claims and the driver dashboard.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

  (Use `--base main` if plan 2 is already merged.) From then on, each task's commit step ends with `git push` and `gh pr checks --watch`.
- Read once, before task 4: in `node_modules/next/dist/docs/01-app/`, `01-getting-started/16-proxy.md`, `03-api-reference/03-file-conventions/proxy.md`, `02-guides/authentication-with-cache-components.md`, `02-guides/authentication.md`, `02-guides/forms.md`, `02-guides/server-actions.md`, `01-getting-started/07-mutating-data.md`, and in `03-api-reference/04-functions/`, `cookies.md`, `updateTag.md`, `redirect.md` and `not-found.md`. Also the installed types: `node_modules/@supabase/ssr/dist/main/createServerClient.d.ts` and `types.d.ts` (`setAll(cookies, headers)`), and in `node_modules/.pnpm/@supabase+auth-js@2.119.2/.../GoTrueClient.d.ts`, `signInWithOAuth`, `exchangeCodeForSession(code, { flowId })` and `getClaims`.

## File structure at the end of this plan

New or modified compared with plan 2:

```
supabase/
  migrations/<timestamp>_availability_window.sql   (12-hour trigger)
  tests/09_availability_window_test.sql
  seed.sql                                         (+ E2E test users, Julián Ríos)
scripts/
  seed.mjs                                         (passes E2E_PASSWORD with set_config)
  e2e-fixtures.mjs, lib/fixtures.mjs (+test)       (reset a test user, create an invitation)
.env.db.example                                    (+ E2E_PASSWORD)
next.config.ts                                     (serverActions.bodySizeLimit)
src/
  proxy.ts (+test)                                 (refreshes the session only)
  lib/
    supabase/cookies.ts, supabase/server.ts        (httpOnly session cookies)
    auth/
      session.ts        (contract 1: Role, User, currentUser, requireUser, requireAdmin, userFromClient)
      return-path.ts    (+test: safeReturnPath, signInPath, postSignInPath, RETURN_TO_COOKIE)
      origin.ts         (+test: requestOrigin)
      destination.ts    (resolveDestination)
      driver.ts         (OwnDriver, getOwnDriver, requireDriver, driverForAction, canBeAvailable)
      actions.ts        ('use server': signInWithGoogle, signOut)
    actions/
      result.ts         (+test, contract 2)
      invalidate.ts     (+test, contract 4)
      drivers.ts        (insertDriverWithUniqueSlug, syncDriverServices, driverColumns)
    validation/
      driver.ts         (+test, contract 3)
      form-data.ts, price.ts (+test), availability.ts (+test), claim.ts (+test),
      fares.ts (+test), fare-fields.ts, shared-ride.ts (+test)
    data/panel.ts       (dashboard reads with the session, never cached)
    browser/resize-photo.ts
    domain/
      photo.ts (+test)                              (new)
      slug.ts, availability.ts, navigation.ts, shared-rides.ts, format.ts (+tests)   (additions)
    config/security.ts (+test)                      (form-action)
  components/
    auth-page.tsx, google-sign-in.tsx
    forms/field.tsx, submit-button.tsx, result-notice.tsx, use-form-action.ts, driver-fields.tsx
  app/
    ingresar/page.tsx
    auth/callback/route.ts
    registro/page.tsx, actions.ts, signup-form.tsx
    reclamar/[token]/page.tsx, actions.ts, claim-form.tsx
    panel/
      layout.tsx, error.tsx, panel-navigation.tsx, status-notice.tsx
      page.tsx, actions.ts, availability-control.tsx
      perfil/page.tsx, actions.ts, profile-form.tsx, photo-uploader.tsx
      tarifas/page.tsx, actions.ts, fares-form.tsx
      viajes/page.tsx, actions.ts, publish-form.tsx, ride-controls.tsx, own-ride-card.tsx
      guardias/page.tsx
e2e/
  support/session.ts, support/fixtures.ts
  auth.spec.ts, driver-dashboard.spec.ts, onboarding.spec.ts
  realtime.spec.ts, accessibility.spec.ts            (modified)
docs/glossary.md                                    (Code API: names added by plan 3)
CLAUDE.md                                           (db:seed and E2E_PASSWORD)
```

Expected counts: Vitest 208 → **340**, pgTAP 125 → **131**, E2E 23 → **43** (auth 6, dashboard 5, onboarding 2, axe +7).

---

### Task 1: Availability window in the database

Spec 8.2 caps availability at 12 hours. The Server Action computes it with `computeAvailableUntil`, but a signed-in driver can also write `availabilities` through the Data API with their own token, so the database enforces the same cap. One minute of margin covers the clock difference between the app server and the database.

**Files:**
- Create: `supabase/migrations/<timestamp>_availability_window.sql` (with `supabase migration new`), `supabase/tests/09_availability_window_test.sql`

**Interfaces:**
- Consumes: `public.availabilities` and the "availabilities: driver manages their own" policy (security migration).
- Produces: trigger `availabilities_limit_window` (function `private.limit_availability_window()`): any write with `available_until > now() + 12 h 1 min` fails with SQLSTATE `23514`, which `failureFromPostgres` (task 2) maps to `invalid`.

- [ ] **Step 1: Write the failing pgTAP test**

Create `supabase/tests/09_availability_window_test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

truncate public.towns, public.services, public.claim_attempts cascade;

insert into auth.users (id, email) values ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local');

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.drivers (id, town_id, user_id, slug, name, phone, status, visible, source, consented_at) values
  ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-00000000000a', 'ana', 'Ana', '+5493476000001', 'active', true, 'admin', now());

select has_trigger('public', 'availabilities', 'availabilities_limit_window', 'availabilities has the 12-hour trigger');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.availabilities (driver_id, town_id, available_until)
    values ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '12 hours')$$,
  'a driver can be available for exactly 12 hours');
select throws_ok(
  $$update public.availabilities set available_until = now() + interval '13 hours'
     where driver_id = '20000000-0000-4000-8000-00000000000a'$$,
  '23514', null, 'a driver cannot extend it past 12 hours');
select throws_ok(
  $$insert into public.availabilities (driver_id, town_id, available_until)
    values ('20000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', now() + interval '2 days')
    on conflict (driver_id) do update set available_until = excluded.available_until$$,
  '23514', null, 'the upsert of the dashboard is limited too');
select lives_ok(
  $$update public.availabilities set available_until = now() + interval '1 hour'
     where driver_id = '20000000-0000-4000-8000-00000000000a'$$,
  'shortening it works');

reset role;
select throws_ok(
  $$update public.availabilities set available_until = now() + interval '1 day'
     where driver_id = '20000000-0000-4000-8000-00000000000a'$$,
  '23514', null, 'the limit also applies to the admin, the seed and the scripts');

select * from finish();
rollback;
```

- [ ] **Step 2: Run it to see it fail**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm db:test 09
```

Expected: `✗ 09_availability_window_test.sql: 2/6` (the trigger does not exist: only the two `lives_ok` pass).

- [ ] **Step 3: Write the migration**

```bash
pnpm exec supabase migration new availability_window
```

Expected: it creates an empty `supabase/migrations/<timestamp>_availability_window.sql` (it only creates the file, no Docker). Write in it:

```sql
-- =====================================================================
-- Rumbo · Availability window
-- Spec 8.2: a driver is available for 12 hours at most. The Server Action
-- computes it (computeAvailableUntil); this trigger enforces it for any
-- write, because a signed-in driver can also call the Data API directly.
-- One minute of margin covers the clock difference between the app server
-- and the database. It applies to everyone (admin, seed and scripts too).
-- =====================================================================

create function private.limit_availability_window()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.available_until > now() + interval '12 hours 1 minute' then
    raise exception 'Availability cannot last more than 12 hours' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger availabilities_limit_window
  before insert or update on public.availabilities
  for each row execute function private.limit_availability_window();
```

The function has no `GRANT EXECUTE`: Postgres checks trigger functions when the trigger is created, not when it fires (the same as `private.protect_driver_columns()`).

- [ ] **Step 4: Apply it to the development project and run every test**

```bash
pnpm db:push --dry-run
pnpm db:push --yes
pnpm db:test
pnpm db:advisors
pnpm db:types
git diff --stat src/lib/supabase/database.types.ts
```

Expected: the dry run lists only `availability_window`; `131 tests passed, 0 file(s) with failures.`; the advisors report no unexpected WARN or ERROR; the generated types do not change (a trigger does not appear in them), so `git diff --stat` prints nothing. On the PR, the CI `database` job finds the migration already applied and runs the same 131 tests.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/*_availability_window.sql supabase/tests/09_availability_window_test.sql
git commit -m "feat(db): cap availability at 12 hours in the database

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

### Task 2: Server Action results and cache invalidation

Contract sections 2 and 4. Every Server Action of plans 3 and 4 returns `ActionResult` and invalidates through these functions.

**Files:**
- Create: `src/lib/actions/result.ts`, `src/lib/actions/result.test.ts`
- Create: `src/lib/actions/invalidate.ts`, `src/lib/actions/invalidate.test.ts`

**Interfaces:**
- Consumes: `tags` (`@/lib/data/tags`), `updateTag` (`next/cache`).
- Produces (`@/lib/actions/result`): `type ErrorCode`, `type ActionResult<T = void>`, `ERROR_MESSAGES: Record<ErrorCode, string>`, `success<T>(data: T): ActionResult<T>`, `failure(code, message, fields?): ActionResult<never>`, `failureFromPostgres(error: { code?: string; message: string }): ActionResult<never>`, `fieldErrors(error: ZodError): Record<string, string>`, `failureFromZod(error: ZodError): ActionResult<never>`, `isFailure<T extends object>(value: T | ActionResult<never>): value is ActionResult<never>`.
- Produces (`@/lib/actions/invalidate`): `invalidateProfile(townId, driverId)`, `invalidateVisibility(townId, driverId)`, `invalidateAvailability(townId)`, `invalidateFares(townId)`, `invalidateSharedRides(townId)`, `invalidateDutyShifts(townId)`, `invalidateCatalogs()`, all `: void`.

- [ ] **Step 1: Write the failing tests**

Create `src/lib/actions/result.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { ERROR_MESSAGES, failure, failureFromPostgres, failureFromZod, fieldErrors, isFailure, success } from './result'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('success and failure', () => {
  it('wraps the data', () => {
    expect(success({ id: 'x' })).toEqual({ ok: true, data: { id: 'x' } })
  })

  it('only adds fields when there are any', () => {
    expect(failure('invalid', 'Revisá')).toEqual({ ok: false, error: { code: 'invalid', message: 'Revisá' } })
    expect(failure('invalid', 'Revisá', { name: 'Falta' })).toEqual({
      ok: false,
      error: { code: 'invalid', message: 'Revisá', fields: { name: 'Falta' } },
    })
  })
})

describe('failureFromPostgres', () => {
  it.each([
    ['42501', 'forbidden'],
    ['23505', 'conflict'],
    ['23514', 'invalid'],
    ['22023', 'invalid'],
    ['54000', 'rate-limited'],
  ] as const)('maps %s to %s with the Spanish message', (code, expected) => {
    expect(failureFromPostgres({ code, message: 'raw detail' })).toEqual({
      ok: false,
      error: { code: expected, message: ERROR_MESSAGES[expected] },
    })
  })

  it('anything else is internal, logged and never shown', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const result = failureFromPostgres({ code: 'PGRST301', message: 'JWT expired at 12:00' })
    expect(result).toEqual({ ok: false, error: { code: 'internal', message: ERROR_MESSAGES.internal } })
    expect(JSON.stringify(result)).not.toContain('JWT')
    expect(log).toHaveBeenCalledOnce()
  })

  it('an error without a code is internal', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(failureFromPostgres({ message: 'fetch failed' })).toMatchObject({ ok: false, error: { code: 'internal' } })
  })
})

describe('failureFromZod', () => {
  const schema = z.object({
    name: z.string().min(2, 'Muy corto').max(3, 'Muy largo'),
    seats: z.number({ error: 'Tiene que ser un número' }),
  })

  it('keeps the first message of each field', () => {
    const result = schema.safeParse({ name: '', seats: 'x' })
    if (result.success) throw new Error('expected a failure')
    expect(fieldErrors(result.error)).toEqual({ name: 'Muy corto', seats: 'Tiene que ser un número' })
    expect(failureFromZod(result.error)).toEqual({
      ok: false,
      error: { code: 'invalid', message: ERROR_MESSAGES.invalid, fields: { name: 'Muy corto', seats: 'Tiene que ser un número' } },
    })
  })

  it('ignores issues without a field', () => {
    const result = z.string({ error: 'Texto' }).safeParse(1)
    if (result.success) throw new Error('expected a failure')
    expect(fieldErrors(result.error)).toEqual({})
  })
})

describe('isFailure', () => {
  it('tells an action context from a failure', () => {
    expect(isFailure({ driverId: 'x' })).toBe(false)
    expect(isFailure(failure('forbidden', 'No'))).toBe(true)
  })
})
```

Create `src/lib/actions/invalidate.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { updateTag } = vi.hoisted(() => ({ updateTag: vi.fn() }))
vi.mock('next/cache', () => ({ updateTag }))

import {
  invalidateAvailability,
  invalidateCatalogs,
  invalidateDutyShifts,
  invalidateFares,
  invalidateProfile,
  invalidateSharedRides,
  invalidateVisibility,
} from './invalidate'

const invalidated = () => updateTag.mock.calls.map(([tag]) => tag as string).sort()

beforeEach(() => {
  updateTag.mockClear()
})

// Plans 3 and 4 rely on these exact sets (contract, section 4).
describe('invalidate', () => {
  it('profile: driver, drivers and duty shifts', () => {
    invalidateProfile('t1', 'd1')
    expect(invalidated()).toEqual(['driver:d1', 'drivers:t1', 'duty-shifts:t1'])
  })

  it('visibility: everything RLS filters by visibility', () => {
    invalidateVisibility('t1', 'd1')
    expect(invalidated()).toEqual([
      'availabilities:t1',
      'driver:d1',
      'drivers:t1',
      'duty-shifts:t1',
      'fares:t1',
      'shared-rides:t1',
    ])
  })

  it.each([
    ['availability', invalidateAvailability, 'availabilities:t1'],
    ['fares', invalidateFares, 'fares:t1'],
    ['shared rides', invalidateSharedRides, 'shared-rides:t1'],
    ['duty shifts', invalidateDutyShifts, 'duty-shifts:t1'],
  ] as const)('%s invalidates only its tag', (_name, invalidate, tag) => {
    invalidate('t1')
    expect(invalidated()).toEqual([tag])
  })

  it('catalogs: towns and services', () => {
    invalidateCatalogs()
    expect(invalidated()).toEqual(['services', 'towns'])
  })
})
```

- [ ] **Step 2: Run them to see them fail**

```bash
pnpm test src/lib/actions
```

Expected: FAIL, `Failed to resolve import "./result"` and `"./invalidate"`.

- [ ] **Step 3: Implement the results**

Create `src/lib/actions/result.ts`:

```ts
import type { ZodError } from 'zod'

export type ErrorCode = 'unauthenticated' | 'forbidden' | 'invalid' | 'not-found' | 'conflict' | 'rate-limited' | 'internal'

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ErrorCode; message: string; fields?: Record<string, string> } }

/** Default user-facing message for each code (spec 11: never the raw error). */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  unauthenticated: 'Tu sesión venció. Volvé a ingresar.',
  forbidden: 'No tenés permiso para hacer este cambio.',
  invalid: 'Revisá los datos marcados.',
  'not-found': 'No encontramos lo que querías cambiar. Recargá la página.',
  conflict: 'Ese dato ya está cargado.',
  'rate-limited': 'Hiciste demasiados intentos. Esperá un rato y probá de nuevo.',
  internal: 'No pudimos guardar los cambios. Probá de nuevo en unos segundos.',
}

const POSTGRES_CODES: Record<string, ErrorCode> = {
  '42501': 'forbidden',
  '23505': 'conflict',
  '23514': 'invalid',
  '22023': 'invalid',
  '54000': 'rate-limited',
}

export function success<T>(data: T): ActionResult<T> {
  return { ok: true, data }
}

export function failure(code: ErrorCode, message: string, fields?: Record<string, string>): ActionResult<never> {
  return { ok: false, error: fields ? { code, message, fields } : { code, message } }
}

/** Maps a Postgres/PostgREST error to a Spanish message. Unexpected errors are logged (Vercel logs), never shown. */
export function failureFromPostgres(error: { code?: string; message: string }): ActionResult<never> {
  const code = (error.code ? POSTGRES_CODES[error.code] : undefined) ?? 'internal'
  if (code === 'internal') console.error(`[action] unexpected database error ${error.code ?? 'without code'}: ${error.message}`)
  return failure(code, ERROR_MESSAGES[code])
}

/** First message of each top-level field. The keys are the form field names. */
export function fieldErrors(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (key === undefined) continue
    fields[String(key)] ??= issue.message
  }
  return fields
}

export function failureFromZod(error: ZodError): ActionResult<never> {
  return failure('invalid', ERROR_MESSAGES.invalid, fieldErrors(error))
}

/** Narrows the union returned by the action helpers ("a context or the failure to return"). */
export function isFailure<T extends object>(value: T | ActionResult<never>): value is ActionResult<never> {
  return 'ok' in value
}
```

- [ ] **Step 4: Implement the invalidation**

Create `src/lib/actions/invalidate.ts`:

```ts
import { updateTag } from 'next/cache'
import { tags } from '@/lib/data/tags'

// Only from Server Actions: updateTag expires the tag right away, so the action's own
// re-render already reads fresh data (read-your-own-writes). Each mutation invalidates
// only what it changes (spec, section 5).

/** Name, photo, phones, vehicle or services: the profile, the directory and the duty shifts (they show name, phone and photo). */
export function invalidateProfile(townId: string, driverId: string): void {
  updateTag(tags.driver(driverId))
  updateTag(tags.drivers(townId))
  updateTag(tags.dutyShifts(townId))
}

/** Visibility or status changed: RLS changes what anon sees in every table of the town. */
export function invalidateVisibility(townId: string, driverId: string): void {
  invalidateProfile(townId, driverId)
  updateTag(tags.fares(townId))
  updateTag(tags.sharedRides(townId))
  updateTag(tags.availabilities(townId))
}

export function invalidateAvailability(townId: string): void {
  updateTag(tags.availabilities(townId))
}

export function invalidateFares(townId: string): void {
  updateTag(tags.fares(townId))
}

export function invalidateSharedRides(townId: string): void {
  updateTag(tags.sharedRides(townId))
}

export function invalidateDutyShifts(townId: string): void {
  updateTag(tags.dutyShifts(townId))
}

export function invalidateCatalogs(): void {
  updateTag(tags.towns())
  updateTag(tags.services())
}
```

- [ ] **Step 5: Run the tests, the linter and the types**

```bash
pnpm test && pnpm lint && pnpm typecheck
```

Expected: `Tests  227 passed (227)`; no lint or type errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/actions
git commit -m "feat(actions): add typed Server Action results and tag invalidation

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

### Task 3: Driver data and price validation

Contract section 3. The same parsing serves self-registration (task 9), the profile (task 11) and the admin's "add driver" form (plan 4).

**Files:**
- Create: `src/lib/validation/form-data.ts`, `src/lib/validation/price.ts`, `src/lib/validation/price.test.ts`
- Create: `src/lib/validation/driver.ts`, `src/lib/validation/driver.test.ts`
- Modify: `src/lib/domain/slug.ts`, `src/lib/domain/slug.test.ts` (`slugCandidates`), `src/lib/domain/format.ts` (`priceInputText`)

**Interfaces:**
- Consumes: `normalizeArPhone` (`@/lib/domain/phone`), `slugify`, `uniqueSlug` (`@/lib/domain/slug`), `fieldErrors` (task 2).
- Produces:
  - `@/lib/validation/form-data`: `formText(form, name): string`, `formChecked(form, name): boolean`, `formTexts(form, name): string[]`.
  - `@/lib/validation/price`: `MAX_PRICE`, `parsePrice(text): number | null`, `priceField` (required, `string → number`), `optionalPriceField` (`string → number | null`), `optionalText(max, message)` (`string → string | null`).
  - `@/lib/validation/driver`: `type DriverData`, `DRIVER_FORM_FIELDS` (the FormData names: `name`, `phone`, `phoneIsMobile` for the "¿Es celular?" checkbox, `whatsapp`, `bio`, `vehicleMake`, `vehicleModel`, `vehicleColor`, `vehicleSeats`, `services` with one checkbox per catalog slug), `driverDataSchema: z.ZodType<DriverData>`, `readDriverForm(form: FormData): ReturnType<typeof driverDataSchema.safeParse>`.
  - `@/lib/domain/slug`: `slugCandidates(base, taken: ReadonlySet<string>, count): string[]`.
  - `@/lib/domain/format`: `priceInputText(pesos): string` ("48.000", read back by `parsePrice`).

- [ ] **Step 1: Write the failing tests**

Create `src/lib/validation/price.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { priceInputText } from '@/lib/domain/format'
import { optionalPriceField, optionalText, parsePrice, priceField } from './price'

describe('parsePrice', () => {
  it.each([
    ['45000', 45000],
    ['45.000', 45000],
    ['$ 45.000', 45000],
    ['$45.000', 45000],
    ['1.234.567', 1234567],
    [' 3000 ', 3000],
  ])('"%s" → %d', (text, expected) => {
    expect(parsePrice(text)).toBe(expected)
  })

  it.each(['', 'abc', '45,50', '45.00', '4.5000', '-100', '1e5'])('"%s" is not a price', (text) => {
    expect(parsePrice(text)).toBeNull()
  })
})

describe('price fields', () => {
  it('a required price rejects empty, zero and the database limit', () => {
    expect(priceField.safeParse('12.000')).toMatchObject({ success: true, data: 12000 })
    expect(priceField.safeParse('').success).toBe(false)
    expect(priceField.safeParse('0').success).toBe(false)
    expect(priceField.safeParse('100.000.001').success).toBe(false)
  })

  it('an optional price turns empty into null', () => {
    expect(optionalPriceField.safeParse('  ')).toMatchObject({ success: true, data: null })
    expect(optionalPriceField.safeParse('3.000')).toMatchObject({ success: true, data: 3000 })
    expect(optionalPriceField.safeParse('tres mil').success).toBe(false)
  })

  it('optional text trims and turns empty into null', () => {
    const field = optionalText(5, 'Muy largo')
    expect(field.safeParse('  hola ')).toMatchObject({ success: true, data: 'hola' })
    expect(field.safeParse('   ')).toMatchObject({ success: true, data: null })
    expect(field.safeParse('larguísimo').success).toBe(false)
  })
})

describe('priceInputText', () => {
  it('formats with dots and parsePrice reads it back', () => {
    expect(priceInputText(48000)).toBe('48.000')
    expect(priceInputText(500)).toBe('500')
    expect(parsePrice(priceInputText(1234567))).toBe(1234567)
  })
})
```

Create `src/lib/validation/driver.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { DRIVER_FORM_FIELDS, readDriverForm } from './driver'

function form(values: Record<string, string | string[]>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(name, item)
  }
  return data
}

const VALID = {
  name: '  Nora Núñez ',
  phone: '3476 15 656875',
  phoneIsMobile: 'on',
  whatsapp: '',
  bio: '',
  vehicleMake: 'Fiat',
  vehicleModel: 'Cronos',
  vehicleColor: '',
  vehicleSeats: '4',
  services: ['dentro-del-pueblo', 'mascotas', 'mascotas'],
}

describe('readDriverForm', () => {
  it('normalizes the phone and turns empty fields into null', () => {
    const result = readDriverForm(form(VALID))
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      name: 'Nora Núñez',
      phone: '+5493476656875',
      whatsapp: null,
      bio: null,
      vehicleMake: 'Fiat',
      vehicleModel: 'Cronos',
      vehicleColor: null,
      vehicleSeats: 4,
      services: ['dentro-del-pueblo', 'mascotas'],
    })
  })

  it('a landline without "¿Es celular?" stays a landline', () => {
    const result = readDriverForm(form({ ...VALID, phone: '3476 421234', phoneIsMobile: [] }))
    expect(result.data?.phone).toBe('+543476421234')
  })

  it('a WhatsApp different from the phone is stored as a mobile', () => {
    const result = readDriverForm(form({ ...VALID, phone: '3476 421234', phoneIsMobile: [], whatsapp: '3476 656875' }))
    expect(result.data).toMatchObject({ phone: '+543476421234', whatsapp: '+5493476656875' })
  })

  it('a WhatsApp equal to the phone is stored as null', () => {
    const result = readDriverForm(form({ ...VALID, whatsapp: '+54 9 3476 65-6875' }))
    expect(result.data?.whatsapp).toBeNull()
  })

  it('reports every invalid field at once, in Spanish', () => {
    const result = readDriverForm(
      form({ ...VALID, name: 'A', phone: '123', whatsapp: 'abc', vehicleSeats: '40', services: ['Mascotas!'] }),
    )
    expect(result.success).toBe(false)
    if (result.success) return
    expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(['name', 'phone', 'services', 'vehicleSeats', 'whatsapp'])
    expect(fieldErrors(result.error).vehicleSeats).toBe('Los lugares van de 1 a 20.')
  })

  it('a name without letters is not valid (the slug would be empty)', () => {
    const result = readDriverForm(form({ ...VALID, name: '!!!' }))
    expect(result.success).toBe(false)
  })

  it('DRIVER_FORM_FIELDS names every field it reads (plan 4 builds its form with them)', () => {
    const data = new FormData()
    data.set(DRIVER_FORM_FIELDS.name, 'Nora Núñez')
    data.set(DRIVER_FORM_FIELDS.phone, '3476 421234')
    data.set(DRIVER_FORM_FIELDS.whatsapp, '3476 656875')
    data.set(DRIVER_FORM_FIELDS.bio, 'Hola')
    data.set(DRIVER_FORM_FIELDS.vehicleMake, 'Fiat')
    data.set(DRIVER_FORM_FIELDS.vehicleModel, 'Cronos')
    data.set(DRIVER_FORM_FIELDS.vehicleColor, 'Rojo')
    data.set(DRIVER_FORM_FIELDS.vehicleSeats, '4')
    data.append(DRIVER_FORM_FIELDS.services, 'mascotas')
    expect(readDriverForm(data).data).toEqual({
      name: 'Nora Núñez',
      phone: '+543476421234',
      whatsapp: '+5493476656875',
      bio: 'Hola',
      vehicleMake: 'Fiat',
      vehicleModel: 'Cronos',
      vehicleColor: 'Rojo',
      vehicleSeats: 4,
      services: ['mascotas'],
    })
  })

  it('missing fields count as empty', () => {
    const result = readDriverForm(form({}))
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toMatchObject({ name: 'Escribí tu nombre y apellido.', phone: 'Escribí tu teléfono.' })
  })
})
```

Replace `src/lib/domain/slug.test.ts` with:

```ts
import { describe, expect, it } from 'vitest'
import { isValidSlug, MAX_SLUG_LENGTH, slugCandidates, slugify, uniqueSlug } from './slug'

describe('slugify', () => {
  it.each([
    ['Diego Scattolini', 'diego-scattolini'],
    ['Almirón Mónica', 'almiron-monica'],
    ['Peña & Hijos', 'pena-hijos'],
    ['Ñandú', 'nandu'],
    ['  --Hola--  ', 'hola'],
    ['', ''],
  ])('"%s" → "%s"', (text, expected) => {
    expect(slugify(text)).toBe(expected)
  })

  it('cuts at the maximum length without leaving a trailing hyphen', () => {
    const result = slugify('palabra '.repeat(10))
    expect(result.length).toBeLessThanOrEqual(MAX_SLUG_LENGTH)
    expect(result.endsWith('-')).toBe(false)
  })
})

describe('uniqueSlug', () => {
  it('returns the base if it is free', () => {
    expect(uniqueSlug('ana', new Set())).toBe('ana')
  })

  it('adds the first free suffix', () => {
    expect(uniqueSlug('diego', new Set(['diego', 'diego-2']))).toBe('diego-3')
  })

  it('respects the maximum length when adding the suffix', () => {
    const base = 'a'.repeat(MAX_SLUG_LENGTH)
    const result = uniqueSlug(base, new Set([base]))
    expect(result).toBe(`${'a'.repeat(MAX_SLUG_LENGTH - 2)}-2`)
  })
})

describe('isValidSlug', () => {
  it.each(['ana-perez', 'totoras', 'a1-b2'])('accepts %s', (slug) => {
    expect(isValidSlug(slug)).toBe(true)
  })

  it.each(['', 'Ana', '-ana', 'ana-', 'ana--perez', 'ana perez', '_', 'a'.repeat(MAX_SLUG_LENGTH + 1)])(
    'rejects "%s"',
    (slug) => {
      expect(isValidSlug(slug)).toBe(false)
    },
  )
})

describe('slugCandidates', () => {
  it('lists the free candidates in order', () => {
    expect(slugCandidates('ana-perez', new Set(), 3)).toEqual(['ana-perez', 'ana-perez-2', 'ana-perez-3'])
  })

  it('skips the slugs already known to be taken', () => {
    expect(slugCandidates('ana', new Set(['ana', 'ana-3']), 3)).toEqual(['ana-2', 'ana-4', 'ana-5'])
  })
})
```

- [ ] **Step 2: Run them to see them fail**

```bash
pnpm test src/lib/validation src/lib/domain/slug.test.ts
```

Expected: FAIL: `./price` and `./driver` do not exist, and `slugCandidates is not a function`.

- [ ] **Step 3: Implement the form helpers and the prices**

Create `src/lib/validation/form-data.ts`:

```ts
/** Text of a field: '' when it is missing or is a file. */
export function formText(form: FormData, name: string): string {
  const value = form.get(name)
  return typeof value === 'string' ? value : ''
}

/** A checkbox without a `value` attribute sends "on" when it is checked and nothing when it is not. */
export function formChecked(form: FormData, name: string): boolean {
  return form.get(name) === 'on'
}

/** Every text value of a repeated field (checkboxes with the same name). */
export function formTexts(form: FormData, name: string): string[] {
  return form.getAll(name).filter((value): value is string => typeof value === 'string')
}
```

Create `src/lib/validation/price.ts`:

```ts
import { z } from 'zod'

/** Same limit as the database CHECK on fares.price and shared_rides.price_per_person. */
export const MAX_PRICE = 100_000_000

/** "$ 45.000", "45.000" or "45000" → 45000. null if it is not a whole number of pesos. */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/\$/g, '').replace(/\s/g, '')
  if (!/^(\d{1,3}(\.\d{3})+|\d+)$/.test(clean)) return null
  const value = Number(clean.replace(/\./g, ''))
  return Number.isSafeInteger(value) ? value : null
}

const PRICE_MESSAGE = 'Escribí el precio en pesos, sin centavos (por ejemplo 45.000).'

/** Required price field (text in the form, integer after parsing). */
export const priceField = z
  .string()
  .trim()
  .transform((text, ctx) => {
    const value = parsePrice(text)
    if (value === null || value < 1 || value > MAX_PRICE) {
      ctx.addIssue({ code: 'custom', message: PRICE_MESSAGE })
      return z.NEVER
    }
    return value
  })

/** Optional price field: '' is "no price". */
export const optionalPriceField = z
  .string()
  .trim()
  .transform((text, ctx) => {
    if (text === '') return null
    const value = parsePrice(text)
    if (value === null || value < 1 || value > MAX_PRICE) {
      ctx.addIssue({ code: 'custom', message: PRICE_MESSAGE })
      return z.NEVER
    }
    return value
  })

/** Optional text: trimmed, '' becomes null. */
export function optionalText(max: number, message: string) {
  return z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => (value.length > 0 ? value : null))
}
```

In `src/lib/domain/format.ts`, add after `formatPrice`:

```ts
const plainNumberFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

/** Value for a price input: "48.000", without the currency sign (parsePrice reads it back). */
export function priceInputText(pesos: number): string {
  return plainNumberFormatter.format(pesos)
}
```

- [ ] **Step 4: Implement the driver validation**

Create `src/lib/validation/driver.ts`:

```ts
import { z } from 'zod'
import { normalizeArPhone } from '@/lib/domain/phone'
import { slugify } from '@/lib/domain/slug'
import { formChecked, formText, formTexts } from './form-data'
import { optionalText } from './price'

/** Data edited by the driver (plan 3) and by the admin when adding a driver (plan 4). */
export type DriverData = {
  name: string
  /** Already E.164. */
  phone: string
  /** Already E.164, always mobile. null when it is the same as the phone (spec 7: null means "use the phone"). */
  whatsapp: string | null
  bio: string | null
  vehicleMake: string | null
  vehicleModel: string | null
  vehicleColor: string | null
  vehicleSeats: number | null
  /** Catalog slugs, without repeats. */
  services: string[]
}

/**
 * FormData field names that readDriverForm reads. The same keys as DriverData, plus phoneIsMobile.
 * Field errors (failureFromZod) are keyed by these names. Empty optional fields become null.
 */
export const DRIVER_FORM_FIELDS = {
  name: 'name',
  phone: 'phone',
  phoneIsMobile: 'phoneIsMobile', // "¿Es celular?" checkbox: present ('on') when checked
  whatsapp: 'whatsapp',
  bio: 'bio',
  vehicleMake: 'vehicleMake',
  vehicleModel: 'vehicleModel',
  vehicleColor: 'vehicleColor',
  vehicleSeats: 'vehicleSeats',
  services: 'services', // one checkbox per catalog slug
} as const

const SERVICE_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const PHONE_MESSAGE = 'Revisá el teléfono: escribilo con la característica, por ejemplo 3476 15 123456.'
const WHATSAPP_MESSAGE = 'Revisá el WhatsApp: tiene que ser un celular con la característica.'

function isPhone(text: string): boolean {
  return normalizeArPhone(text, { mobile: true }) !== null || normalizeArPhone(text, { mobile: false }) !== null
}

const driverFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Escribí tu nombre y apellido.')
    .max(80, 'El nombre puede tener hasta 80 caracteres.')
    .refine((name) => slugify(name).length > 0, 'El nombre tiene que tener letras.'),
  phone: z.string().trim().min(1, 'Escribí tu teléfono.').refine(isPhone, PHONE_MESSAGE),
  phoneIsMobile: z.boolean(),
  whatsapp: z
    .string()
    .trim()
    .refine((text) => text === '' || normalizeArPhone(text, { mobile: true }) !== null, WHATSAPP_MESSAGE),
  bio: optionalText(500, 'La presentación puede tener hasta 500 caracteres.'),
  vehicleMake: optionalText(40, 'La marca puede tener hasta 40 caracteres.'),
  vehicleModel: optionalText(40, 'El modelo puede tener hasta 40 caracteres.'),
  vehicleColor: optionalText(30, 'El color puede tener hasta 30 caracteres.'),
  vehicleSeats: z
    .string()
    .trim()
    .refine((text) => text === '' || (/^\d{1,2}$/.test(text) && Number(text) >= 1 && Number(text) <= 20), 'Los lugares van de 1 a 20.')
    .transform((text) => (text === '' ? null : Number(text))),
  services: z.array(z.string().regex(SERVICE_SLUG, 'Elegí servicios de la lista.')).max(20, 'Elegí servicios de la lista.'),
})

/** Validates the raw form values and normalizes the phones (spec 8.6). */
export const driverDataSchema: z.ZodType<DriverData> = driverFormSchema.transform((raw, ctx) => {
  const phone = normalizeArPhone(raw.phone, { mobile: raw.phoneIsMobile })
  const whatsapp = raw.whatsapp === '' ? null : normalizeArPhone(raw.whatsapp, { mobile: true })
  if (!phone) {
    ctx.addIssue({ code: 'custom', path: ['phone'], message: PHONE_MESSAGE })
    return z.NEVER
  }
  return {
    name: raw.name,
    phone,
    whatsapp: whatsapp === phone ? null : whatsapp,
    bio: raw.bio,
    vehicleMake: raw.vehicleMake,
    vehicleModel: raw.vehicleModel,
    vehicleColor: raw.vehicleColor,
    vehicleSeats: raw.vehicleSeats,
    services: [...new Set(raw.services)],
  }
})

/** Turns the driver form's FormData (DRIVER_FORM_FIELDS, `<DriverFields>` renders them) into DriverData. */
export function readDriverForm(form: FormData): ReturnType<typeof driverDataSchema.safeParse> {
  const F = DRIVER_FORM_FIELDS
  return driverDataSchema.safeParse({
    name: formText(form, F.name),
    phone: formText(form, F.phone),
    phoneIsMobile: formChecked(form, F.phoneIsMobile),
    whatsapp: formText(form, F.whatsapp),
    bio: formText(form, F.bio),
    vehicleMake: formText(form, F.vehicleMake),
    vehicleModel: formText(form, F.vehicleModel),
    vehicleColor: formText(form, F.vehicleColor),
    vehicleSeats: formText(form, F.vehicleSeats),
    services: formTexts(form, F.services),
  })
}
```

Notes on behavior:
- Each field is validated on its own (`refine` per field), so every invalid field is reported at once. The phone is normalized in the final `transform`, with the "¿Es celular?" flag (spec 8.6).
- A WhatsApp equal to the phone is stored as `null`: spec 7 says `null` means "use the phone".

- [ ] **Step 5: Add `slugCandidates`**

Append to `src/lib/domain/slug.ts`:

```ts
/**
 * The first `count` free candidates, in order: base, base-2, base-3…
 * A signed-in driver only sees the slugs of visible drivers (RLS), so the insert can still hit
 * the unique constraint: the caller tries the next candidate (see insertDriverWithUniqueSlug).
 */
export function slugCandidates(base: string, taken: ReadonlySet<string>, count: number): string[] {
  const used = new Set(taken)
  const candidates: string[] = []
  while (candidates.length < count) {
    const candidate = uniqueSlug(base, used)
    candidates.push(candidate)
    used.add(candidate)
  }
  return candidates
}
```

- [ ] **Step 6: Run the tests, the linter and the types**

```bash
pnpm test && pnpm lint && pnpm typecheck
```

Expected: `Tests  254 passed (254)`; no lint or type errors.

- [ ] **Step 7: Commit**

```bash
git add src/lib/validation src/lib/domain/slug.ts src/lib/domain/slug.test.ts src/lib/domain/format.ts
git commit -m "feat(validation): validate driver data and prices with Zod

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

### Task 4: Session layer and session-refresh proxy

Contract section 1 and the proxy of section 5.

**Before writing code:** read `01-getting-started/16-proxy.md`, `03-api-reference/03-file-conventions/proxy.md` and `02-guides/authentication-with-cache-components.md` (in `node_modules/next/dist/docs/01-app/`).

**Files:**
- Create: `src/lib/supabase/cookies.ts`
- Modify: `src/lib/supabase/server.ts`
- Create: `src/lib/auth/return-path.ts`, `src/lib/auth/return-path.test.ts`
- Create: `src/lib/auth/session.ts`, `src/lib/auth/destination.ts`
- Create: `src/proxy.ts`, `src/proxy.test.ts`

**Interfaces:**
- Consumes: `publicEnv` (`@/lib/env`), `Database` types.
- Produces:
  - `@/lib/supabase/cookies`: `SESSION_COOKIE_OPTIONS: CookieOptionsWithName` (httpOnly, SameSite=Lax, Secure in production, path `/`).
  - `@/lib/supabase/server`: `createServerSupabaseClient()` (now with `SESSION_COOKIE_OPTIONS`) and `type ServerSupabaseClient`.
  - `@/lib/auth/return-path`: `SIGN_IN_PATH = '/ingresar'`, `RETURN_TO_COOKIE = 'rumbo-return-to'`, `RETURN_TO_COOKIE_PATH = '/auth/callback'`, `safeReturnPath(value: unknown): string | null`, `signInPath(returnTo?: string | null, options?: { failed?: boolean }): string`, `postSignInPath({ role, hasDriver, returnTo }): string`.
  - `@/lib/auth/session` (contract 1): `type Role = 'driver' | 'admin'`, `type User = { id: string; email: string | null; role: Role }`, `currentUser(): Promise<User | null>`, `requireUser(returnTo): Promise<User>`, `requireAdmin(returnTo): Promise<User>`, and `userFromClient(supabase: ServerSupabaseClient): Promise<User | null>` for Server Actions.
  - `@/lib/auth/destination`: `resolveDestination(supabase, userId, returnTo: string | null): Promise<string>`.
  - `src/proxy.ts`: `proxy(request)` and `config.matcher` = `['/panel/:path*', '/admin/:path*', '/ingresar', '/registro', '/reclamar/:path*', '/auth/:path*']`.

- [ ] **Step 1: Write the failing tests**

Create `src/lib/auth/return-path.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { postSignInPath, safeReturnPath, signInPath } from './return-path'

describe('safeReturnPath', () => {
  it.each([
    ['/panel', '/panel'],
    ['/panel/viajes?duplicar=abc', '/panel/viajes?duplicar=abc'],
    ['/reclamar/AbC_-123', '/reclamar/AbC_-123'],
    ['/panel/../admin', '/admin'],
  ])('accepts %s', (value, expected) => {
    expect(safeReturnPath(value)).toBe(expected)
  })

  it.each([
    'https://evil.example/panel',
    '//evil.example',
    '/\\evil.example',
    '\\\\evil.example',
    'javascript:alert(1)',
    'panel',
    '/panel\nSet-Cookie: x=1',
    '/ingresar',
    '/ingresar?volver=/panel',
    '/auth/callback',
    `/${'a'.repeat(400)}`,
    '',
  ])('rejects %j', (value) => {
    expect(safeReturnPath(value)).toBeNull()
  })

  it('rejects anything that is not a string', () => {
    expect(safeReturnPath(null)).toBeNull()
    expect(safeReturnPath(['/panel'])).toBeNull()
    expect(safeReturnPath(42)).toBeNull()
  })
})

describe('signInPath', () => {
  it('without a return path', () => {
    expect(signInPath()).toBe('/ingresar')
    expect(signInPath('https://evil.example')).toBe('/ingresar')
  })

  it('with a return path and the error flag', () => {
    expect(signInPath('/reclamar/tok')).toBe('/ingresar?volver=%2Freclamar%2Ftok')
    expect(signInPath('/panel', { failed: true })).toBe('/ingresar?volver=%2Fpanel&error=1')
    expect(signInPath(null, { failed: true })).toBe('/ingresar?error=1')
  })
})

describe('postSignInPath', () => {
  it('goes back to the requested internal path', () => {
    expect(postSignInPath({ role: 'driver', hasDriver: false, returnTo: '/reclamar/tok' })).toBe('/reclamar/tok')
  })

  it('redirects by case when there is no return path (spec 6)', () => {
    expect(postSignInPath({ role: 'admin', hasDriver: false, returnTo: null })).toBe('/admin/conductores')
    expect(postSignInPath({ role: 'driver', hasDriver: true, returnTo: null })).toBe('/panel')
    expect(postSignInPath({ role: 'driver', hasDriver: false, returnTo: null })).toBe('/registro')
  })

  it('ignores an external return path', () => {
    expect(postSignInPath({ role: 'driver', hasDriver: true, returnTo: '//evil.example' })).toBe('/panel')
  })
})
```

Create `src/proxy.test.ts` (Next ships `unstable_doesMiddlewareMatch` to test matchers):

```ts
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { describe, expect, it } from 'vitest'
import { config } from './proxy'

describe('proxy matcher', () => {
  it.each(['/panel', '/panel/viajes', '/admin/conductores', '/ingresar', '/registro', '/reclamar/abc', '/auth/callback'])(
    'runs on %s',
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true)
    },
  )

  it.each(['/', '/totoras', '/totoras/conductores/ana-perez', '/totoras/guardias', '/manifest.webmanifest', '/panelito', '/icon-192.png'])(
    'never runs on the public %s',
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false)
    },
  )
})
```

- [ ] **Step 2: Run them to see them fail**

```bash
pnpm test src/lib/auth src/proxy.test.ts
```

Expected: FAIL, `Failed to resolve import "./return-path"` and `"./proxy"`.

- [ ] **Step 3: Session cookie options and the server client**

Create `src/lib/supabase/cookies.ts`:

```ts
import type { CookieOptionsWithName } from '@supabase/ssr'

/**
 * Session cookies (spec 5): httpOnly, SameSite=Lax and Secure in production.
 * httpOnly means the browser client never sees the session: every authenticated read and write
 * goes through the server (Server Components, Server Actions and the OAuth callback).
 * The proxy and the server client must use the same options.
 */
export const SESSION_COOKIE_OPTIONS: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
}
```

Replace `src/lib/supabase/server.ts` with:

```ts
import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { publicEnv } from '@/lib/env'
import { SESSION_COOKIE_OPTIONS } from './cookies'
import type { Database } from './database.types'

/**
 * Client with the user's session (cookies). For /panel, /admin, Server Actions and the OAuth callback.
 * Do not use it inside 'use cache': cookies() is not allowed there.
 * To verify the user on the server use `auth.getClaims()`, never `getSession()`.
 */
export async function createServerSupabaseClient() {
  const env = publicEnv()
  const cookieStore = await cookies()
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Called from a Server Component: cookies cannot be written there.
          // src/proxy.ts refreshes the session before the page renders.
        }
      },
    },
  })
}

export type ServerSupabaseClient = Awaited<ReturnType<typeof createServerSupabaseClient>>
```

- [ ] **Step 4: Return paths**

Create `src/lib/auth/return-path.ts`:

```ts
import type { Role } from './session'

export const SIGN_IN_PATH = '/ingresar'

/** httpOnly cookie that carries the return path through the OAuth round trip (the redirect URL stays fixed). */
export const RETURN_TO_COOKIE = 'rumbo-return-to'
export const RETURN_TO_COOKIE_PATH = '/auth/callback'

const MAX_LENGTH = 300
const BASE = 'https://rumbo.invalid'

function hasControlCharacters(text: string): boolean {
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

/**
 * Only internal paths ("/panel", "/reclamar/…"): anything else is null (contract, section 5).
 * The sign-in page and the OAuth callback are rejected too, so a return path never loops.
 */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_LENGTH) return null
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\') || hasControlCharacters(value)) return null
  const url = new URL(value, BASE)
  if (url.origin !== BASE) return null
  if (url.pathname === SIGN_IN_PATH || url.pathname.startsWith('/auth/')) return null
  return `${url.pathname}${url.search}${url.hash}`
}

/** "/ingresar", "/ingresar?volver=%2Fpanel" or "/ingresar?volver=…&error=1". */
export function signInPath(returnTo?: string | null, options: { failed?: boolean } = {}): string {
  const params = new URLSearchParams()
  const safe = safeReturnPath(returnTo)
  if (safe) params.set('volver', safe)
  if (options.failed) params.set('error', '1')
  const query = params.toString()
  return query ? `${SIGN_IN_PATH}?${query}` : SIGN_IN_PATH
}

/** After sign-in (spec 6): the requested internal path, or admin → /admin/conductores, driver → /panel, the rest → /registro. */
export function postSignInPath({
  role,
  hasDriver,
  returnTo,
}: {
  role: Role
  hasDriver: boolean
  returnTo: string | null
}): string {
  const safe = safeReturnPath(returnTo)
  if (safe) return safe
  if (role === 'admin') return '/admin/conductores'
  return hasDriver ? '/panel' : '/registro'
}
```

- [ ] **Step 5: Session (contract 1) and the post-sign-in destination**

Create `src/lib/auth/session.ts`:

```ts
import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import { createServerSupabaseClient, type ServerSupabaseClient } from '@/lib/supabase/server'
import { signInPath } from './return-path'

export type Role = 'driver' | 'admin' // public.user_role
export type User = { id: string; email: string | null; role: Role }

/**
 * Verified user of a session client: getClaims() checks the JWT (never getSession()), and the role
 * comes from public.profiles, never from user_metadata (spec 9.2). Server Actions call it with
 * their own client so a token refresh is written once.
 */
export async function userFromClient(supabase: ServerSupabaseClient): Promise<User | null> {
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data) return null
  const { sub, email } = data.claims
  const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', sub).maybeSingle()
  if (profileError) throw new Error(`Could not read the profile: ${profileError.message}`)
  if (!profile) return null
  return { id: sub, email: typeof email === 'string' ? email : null, role: profile.role }
}

// React's cache dedupes within one render (layout + page). In Server Actions it does nothing.
const cachedCurrentUser = cache(async () => userFromClient(await createServerSupabaseClient()))

/** null when there is no valid session. */
export async function currentUser(): Promise<User | null> {
  return cachedCurrentUser()
}

/** No session: redirect('/ingresar?volver=<path>'). */
export async function requireUser(returnTo: string): Promise<User> {
  const user = await currentUser()
  if (!user) redirect(signInPath(returnTo))
  return user
}

/** No session: redirect to /ingresar. Signed in but not admin: notFound(). */
export async function requireAdmin(returnTo: string): Promise<User> {
  const user = await requireUser(returnTo)
  if (user.role !== 'admin') notFound()
  return user
}
```

Create `src/lib/auth/destination.ts`:

```ts
import 'server-only'
import type { ServerSupabaseClient } from '@/lib/supabase/server'
import { postSignInPath } from './return-path'

/** Where a just signed-in user goes (spec 6). Uses the caller's client: in the OAuth callback it is the one holding the new session. */
export async function resolveDestination(
  supabase: ServerSupabaseClient,
  userId: string,
  returnTo: string | null,
): Promise<string> {
  const [profile, driver] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', userId).maybeSingle(),
    supabase.from('drivers').select('id').eq('user_id', userId).maybeSingle(),
  ])
  if (profile.error) throw new Error(`Could not read the profile: ${profile.error.message}`)
  if (driver.error) throw new Error(`Could not read the driver: ${driver.error.message}`)
  return postSignInPath({ role: profile.data?.role ?? 'driver', hasDriver: driver.data !== null, returnTo })
}
```

- [ ] **Step 6: The proxy**

Create `src/proxy.ts` (next to `src/app`, as the proxy guide says):

```ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { publicEnv } from '@/lib/env'
import { SESSION_COOKIE_OPTIONS } from '@/lib/supabase/cookies'

/**
 * Only refreshes the session (spec 5): when the access token expired, getClaims() refreshes it and
 * setAll writes the new cookies to the request (for the render) and to the response (for the browser).
 * It authorizes nothing: every protected page and Server Action checks again.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const env = publicEnv()
  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
        // Cache-Control: private, no-store… so no CDN caches a response that carries a session.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
      },
    },
  })

  // Nothing between creating the client and this call (it is what refreshes the token).
  await supabase.auth.getClaims()
  return response
}

// Narrow on purpose: public pages never read cookies and stay cacheable.
export const config = {
  matcher: ['/panel/:path*', '/admin/:path*', '/ingresar', '/registro', '/reclamar/:path*', '/auth/:path*'],
}
```

- [ ] **Step 7: Run the tests, the linter, the types and a build**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
```

Expected: `Tests  290 passed (290)`; no lint or type errors; the build ends with `ƒ Proxy (Middleware)` under the route table, and the public routes keep their marks (`○ /totoras/conductores/ana-perez`, `○ /totoras/tarifas`).

```bash
pnpm start --port 3100 &
until curl -s -o /dev/null http://localhost:3100/totoras; do sleep 1; done
curl -s -D - -o /dev/null http://localhost:3100/totoras | grep -ci '^set-cookie'
curl -s -D - -o /dev/null http://localhost:3100/totoras/conductores/ana-perez | grep -ci '^set-cookie'
pkill -f 'next start --port 3100'
```

Expected: `0` twice: public pages never set cookies (the proxy does not run on them).

- [ ] **Step 8: Commit**

```bash
git add src/lib/supabase src/lib/auth src/proxy.ts src/proxy.test.ts
git commit -m "feat(auth): add the session layer and the session-refresh proxy

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

## Update (2026-11-29): email + password sign-in replaces tasks 5 and 6

**User decision (2026-11-29):** "quiero que el login lo resolvamos con lo nativo de supabase, nada más por ahora". Sign-in is native Supabase **email + password** (chosen over email codes); Google may come later (spec 9.1). Tasks 5 (Google sign-in and the OAuth callback) and 6 (Google provider in the dashboard) below are kept for history only: **do not implement them**. This is what was built instead, on top of tasks 1–4 and 7.

**Auth configuration of the development project, as code.** `supabase/config.jsonc` now only declares what we manage on purpose (Data API exposure and Auth); the local-stack leftovers (ports, `db`, `storage`, `studio`…) are gone, so `supabase config push` cannot touch them (it writes the declared properties and leaves the rest unchanged). Reviewed with `pnpm exec supabase config diff --remote=<SUPABASE_DEV_REF>`, then pushed with `pnpm exec supabase config push --remote=<ref> --yes`:
- `auth.additional_redirect_urls`: `[]` → `["http://localhost:3000/**", "http://localhost:3100/**"]` (`pnpm dev` and the E2E production build).
- `auth.minimum_password_length`: 6 → 10; `auth.password_requirements`: unset → `letters_digits`.
- Already in place and declared: `site_url` `http://localhost:3000`, `enable_signup`, `enable_anonymous_sign_ins = false`, `email.enabled`, `email.enable_confirmations = true`, `email.otp_expiry = 3600`.
- `pnpm db:advisors` passes, and the `auth_leaked_password_protection` allowlist reason is now true.
- **Not pushed:** the Spanish templates `supabase/templates/confirmation.html` and `recovery.html` (links to `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=email|recovery&next=/registro|/nueva-contrasena`). On the free plan Auth answers `entitlement_required` to any template change while the project uses the default email provider. The block to add once there is a custom SMTP is commented in `supabase/config.jsonc`. Until then the project sends Supabase's default English emails, which verify on Supabase and come back to `/auth/confirmar` with a PKCE `?code=` (same browser only).

**Routes** (Spanish UI, `robots: noindex`):
- `/ingresar`: email + password form. `signInWithEmail` (`src/app/ingresar/actions.ts`) calls `signInWithPassword` and redirects with `resolveDestination` (admin → `/admin/conductores`, driver → `/panel`, otherwise `/registro`), honoring `?volver=` through `safeReturnPath`. Errors: "Email o contraseña incorrectos." for a wrong password and for an unknown email; "Confirmá tu email antes de ingresar." (only after the right password). `?error=enlace` explains an email link that did not work. A signed-in user goes straight to their destination. Links to "Crear cuenta" and "Olvidé mi contraseña".
- `/crear-cuenta`: email, password and repeat password. `signUpWithEmail` calls `signUp` with `emailRedirectTo: <origin>/auth/confirmar?next=%2Fregistro` and shows "Te mandamos un mail a {email} para confirmar tu cuenta.", also when the email already has an account (no enumeration).
- `/recuperar`: `requestPasswordReset` calls `resetPasswordForEmail` with `redirectTo: <origin>/auth/confirmar?next=%2Fnueva-contrasena` and always shows the same message, even when Auth refuses to send (a per-address rate limit would reveal an account).
- `/nueva-contrasena`: needs a session (`requireUser`, inside `<Suspense>`). `updatePassword` calls `updateUser({ password })` and redirects by case.
- `/auth/confirmar` (route handler, `ƒ`): `token_hash` + `type` (`email` or `recovery`) → `verifyOtp`, which works on any device; otherwise `code` (+ `sb_flow_id`) → `exchangeCodeForSession`. Then a safe `next` (recovery defaults to `/nueva-contrasena`, a confirmation without `next` goes by case), or `/ingresar?error=enlace`. `Cache-Control: private, no-store`.
- Sign-out: `signOut()` in `src/lib/auth/actions.ts` (local scope, then `/`), as the contract says. There is no `signInWithGoogle`.
- `src/proxy.ts` matcher: adds `/crear-cuenta`, `/recuperar` and `/nueva-contrasena` (`/auth/:path*` was already there). CSP `form-action` stays `'self'` (no Google or Supabase origins; a test pins it).

**Code** (names also in `docs/glossary.md`):
- `src/lib/auth/return-path.ts`: `SIGN_IN_PATH`, `SIGN_UP_PATH`, `PASSWORD_RESET_PATH`, `NEW_PASSWORD_PATH`, `REGISTRATION_PATH`, `type SignInError = 'enlace'`, `signInPath(returnTo?, { error? })` (was `{ failed }` with `error=1`). `RETURN_TO_COOKIE` and `RETURN_TO_COOKIE_PATH` are gone (OAuth only).
- `src/lib/auth/session.ts`: `currentUser()` awaits `connection()` first. supabase-js reads `Date.now()` to check the session expiry, and Cache Components rejects the clock in a runtime prerender (cookies alone allow one): without it, `next start` logged "encountered the unstable value `Date.now()`" on every signed-in request.
- `src/lib/auth/destination.ts`: `redirectIfSignedIn(returnTo)`.
- `src/lib/auth/forms.ts` (no Zod, safe for Client Components): `AUTH_FORM_FIELDS`, `PASSWORD_MIN_LENGTH`, `PASSWORD_HINT`, `AuthFormState`, `INITIAL_AUTH_FORM_STATE`, `typedEmail`, `failedFields`.
- `src/lib/auth/errors.ts` (+test): `AUTH_MESSAGES`, `signInFailure`, `signUpResult`, `passwordUpdateFailure`.
- `src/lib/auth/confirm.ts` (+test): `CONFIRM_PATH`, `ConfirmationType`, `Confirmation`, `parseConfirmation`, `confirmRedirectUrl`.
- `src/lib/auth/origin.ts` (+test): `requestOrigin`, reused from the parked task 5.
- `src/lib/validation/auth.ts` (+test): `PASSWORD_MAX_BYTES`, `passwordSchema` (10+ characters, a-z/A-Z and 0-9 like Auth's `letters_digits`, at most 72 bytes, never trimmed), `readSignInForm` (no password rules), `readSignUpForm`, `readPasswordResetForm`, `readNewPasswordForm`.
- `src/components/auth-page.tsx` (`AuthPage`, with a skip link), `src/components/forms/submit-button.tsx` (`SubmitButton`, as in task 5), `field.tsx` (`Field` only; task 9 adds `TextAreaField` to the same file) and `result-notice.tsx` (`ResultNotice`, task 8 step 4 is already done).
- `e2e/support/session.ts` also exports `TEST_USER_EMAILS` and `testUserPassword()`.

**Tests:** Vitest has 360 tests at this point (password schema, `/auth/confirmar` parsing and `next` safety, error mapping, origin, matcher, CSP). E2E (CI only) `e2e/auth.spec.ts`, 10 tests: sign-in through the form as ana (→ `/panel`, httpOnly cookies) and as admin (→ `/admin/conductores`), `?volver=`, wrong password and unknown email, too-short password on `/crear-cuenta`, the two tests task 7 held back (signed-in driver and admin opening `/ingresar`), a broken email link, `/nueva-contrasena` without a session, the links, no cookies on the public site. `e2e/accessibility.spec.ts`: axe on `/ingresar`, `/ingresar?error=enlace`, `/crear-cuenta`, `/recuperar`, `/nueva-contrasena` (signed in as `new`) and the sign-up error state. **No E2E creates an account**: a real sign-up sends an email through the rate-limited default SMTP.

**Verified locally** against the development project: `pnpm build` (`◐ /ingresar`, `◐ /crear-cuenta`, `◐ /nueva-contrasena`, `○ /recuperar`, `ƒ /auth/confirmar`, `ƒ Proxy`), then `pnpm start --port 3140`: the four pages answer 200 (`/nueva-contrasena` streams the redirect to `/ingresar?volver=%2Fnueva-contrasena`); the sign-in form posted without JavaScript answers 303 to `/panel` (ana), `/admin/conductores` (admin) and `/reclamar/abc` (`new` with `volver`), with an httpOnly, SameSite=Lax session cookie; a wrong password and an unknown email give the same message; signed-in users opening `/ingresar` or `/crear-cuenta` are redirected; `/nueva-contrasena` with the current password answers "Elegí una contraseña distinta…"; broken links to `/auth/confirmar` go to `/ingresar?error=enlace`; `/totoras` sets no cookie. Auth itself rejects `abc123` and `abcdefghijkl` with `weak_password`.

**What later tasks change because of this:**
- **Task 8:** skip step 4 (`ResultNotice` exists). The "by hand" check signs in at `/ingresar` with a test user instead of Google.
- **Task 9:** add `TextAreaField` next to the existing `Field`. By hand: create an account at `/crear-cuenta` with an email that is a member of the Supabase organization (the default SMTP only delivers to members), open the (English) confirmation email in the same browser, land on `/registro`.
- **Task 10:** instead of `GoogleSignIn`, the signed-out claim page shows a link "Ingresar" to `signInPath('/reclamar/<token>')` and a link "Crear cuenta" to `signUpPath('/reclamar/<token>')`. *(Done: the return path now survives sign-up, see the resolved open question below, so the copy does not ask to reopen the link.)* The E2E expects the "Ingresar" link instead of the "Ingresar con Google" button, and the curl check greps `Ingresar`.
- **Task 15:** the glossary already has the auth names; the planned table below still lists the Google ones, so append only the dashboard names. The build table has `ƒ /auth/confirmar` instead of `/auth/callback`. E2E count: auth 10 instead of 6, axe 7 + 6 + the dashboard pages.
- **Plan 5:** production Auth is email + password too (email provider on, confirmations on, the same password rules), with a custom SMTP decision pending; there is no Google OAuth client. The Vercel preview pattern still goes into the development project's allow list. Email links use `{{ .SiteURL }}` once the templates are pushed, so a preview's links would point to the Site URL: previews need their own Site URL or the templates use `{{ .RedirectTo }}`.

**Open questions added by this update:**
- **Custom SMTP for production** (Resend or another provider, and the sender domain): needed before real drivers can sign up, and it unlocks the Spanish templates. Also for development?
- ~~**Return path through sign-up:** a driver who opens an invitation without an account creates one and, after confirming, lands on `/registro`, not back on `/reclamar/<token>`. Carrying the path would mean storing it (a cookie only works in the same browser; user metadata would send the token to Supabase, which decision 2 avoided). OK to just tell them to reopen the link?~~ **Resolved (user decision, 2026-11-29, built with task 10):** the return path rides along to the confirmation link. `/crear-cuenta` reads `?volver=` with `safeReturnPath` and keeps it in a hidden `returnTo` field; `signUpWithEmail` checks it again and passes `confirmRedirectUrl(origin, returnTo ?? REGISTRATION_PATH)` as `emailRedirectTo`, so a new account lands back on `/reclamar/<token>` after confirming. The "Crear cuenta" link on `/ingresar` and the "Ingresar" link on `/crear-cuenta` forward `volver` (`signUpPath`, `signInPath`). Accepted trade-off: the invitation token travels inside the confirmation link Supabase emails to the same person (single-use, expires, and claiming it needs a session and is rate-limited). Limits: with Supabase's default templates the link only works in the browser that signed up (PKCE); and the Spanish `supabase/templates/confirmation.html` (not pushed yet) hardcodes `next=/registro`, so pushing it later loses the return path unless the template takes `next` from `{{ .RedirectTo }}`.

---

### Task 5 (superseded, do not implement): Google sign-in and the OAuth callback

> Replaced by the update above. Kept for history.

**Before writing code:** read `02-guides/forms.md`, `02-guides/server-actions.md` and `03-api-reference/04-functions/redirect.md` and `cookies.md` (in `node_modules/next/dist/docs/01-app/`). In the Supabase docs, "Login with Google" (server-side PKCE) and "Redirect URLs".

**Files:**
- Create: `src/lib/auth/origin.ts`, `src/lib/auth/origin.test.ts`, `src/lib/auth/actions.ts`
- Modify: `src/lib/config/security.ts`, `src/lib/config/security.test.ts`
- Create: `src/components/forms/submit-button.tsx`, `src/components/auth-page.tsx`, `src/components/google-sign-in.tsx`
- Create: `src/app/ingresar/page.tsx`, `src/app/auth/callback/route.ts`
- Create: `e2e/auth.spec.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `RETURN_TO_COOKIE`, `RETURN_TO_COOKIE_PATH`, `safeReturnPath`, `signInPath`, `currentUser`, `resolveDestination` (task 4), `APP_NAME`, `Skeleton`.
- Produces:
  - `@/lib/auth/origin`: `requestOrigin(headers: { get(name): string | null }): string | null`.
  - `@/lib/auth/actions` (`'use server'`): `signInWithGoogle(form: FormData): Promise<void>` (reads `volver`), `signOut(): Promise<void>` (plan 4's admin layout reuses it).
  - `@/components/forms/submit-button`: `SubmitButton(props: ComponentProps<'button'> & { pendingLabel?: string; pending?: boolean })`: always `type="submit"`, disabled while pending or when `disabled` is passed, `className` replaces its default classes (contract 5, as agreed with plan 4).
  - `@/components/auth-page`: `<AuthPage title?>`; `@/components/google-sign-in`: `<GoogleSignIn returnTo={string | null} />`.
  - Routes: `/ingresar` (Spanish UI), `/auth/callback` (GET).

- [ ] **Step 1: Write the failing tests**

Create `src/lib/auth/origin.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { requestOrigin } from './origin'

describe('requestOrigin', () => {
  it('uses the Origin header', () => {
    expect(requestOrigin(new Headers({ origin: 'https://rumbo.vercel.app', host: 'other' }))).toBe('https://rumbo.vercel.app')
    expect(requestOrigin(new Headers({ origin: 'http://localhost:3000' }))).toBe('http://localhost:3000')
  })

  it('falls back to the forwarded host and protocol', () => {
    expect(
      requestOrigin(new Headers({ 'x-forwarded-host': 'rumbo-git-x.vercel.app', 'x-forwarded-proto': 'https', host: 'internal' })),
    ).toBe('https://rumbo-git-x.vercel.app')
    expect(requestOrigin(new Headers({ host: 'localhost:3000' }))).toBe('http://localhost:3000')
    expect(requestOrigin(new Headers({ host: 'rumbo.example' }))).toBe('https://rumbo.example')
  })

  it('ignores an opaque or invalid Origin', () => {
    expect(requestOrigin(new Headers({ origin: 'null', host: 'rumbo.example' }))).toBe('https://rumbo.example')
    expect(requestOrigin(new Headers({ origin: 'javascript:x', host: 'rumbo.example' }))).toBe('https://rumbo.example')
  })

  it('without a usable host there is no origin', () => {
    expect(requestOrigin(new Headers())).toBeNull()
    expect(requestOrigin(new Headers({ host: 'evil.example/path' }))).toBeNull()
    expect(requestOrigin(new Headers({ host: 'rumbo.example', 'x-forwarded-proto': 'ftp' }))).toBeNull()
  })
})
```

In `src/lib/config/security.test.ts`, add this test after the first one inside `describe('buildCsp')`:

```ts
  it('lets a form submitted before hydration follow the Google sign-in redirects', () => {
    const csp = buildCsp({ supabaseUrl: 'https://abcd.supabase.co', development: false })
    expect(csp).toContain("form-action 'self' https://abcd.supabase.co https://accounts.google.com;")
  })
```

- [ ] **Step 2: Run them to see them fail**

```bash
pnpm test src/lib/auth/origin.test.ts src/lib/config
```

Expected: FAIL: `./origin` does not exist and the CSP still has `form-action 'self';`.

- [ ] **Step 3: Implement the origin and the CSP change**

Create `src/lib/auth/origin.ts`:

```ts
type HeaderReader = { get(name: string): string | null }

const HOST = /^[a-z0-9.-]+(:\d{1,5})?$/i

/**
 * Public origin of the request, to build the OAuth `redirectTo`. The browser sends `Origin` on every
 * Server Action POST; the forwarded host is the fallback. A forged value is harmless: Supabase only
 * redirects to the URLs in its allow list.
 */
export function requestOrigin(headers: HeaderReader): string | null {
  const origin = headers.get('origin')
  if (origin && origin !== 'null') {
    try {
      const url = new URL(origin)
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin
    } catch {
      // Not a URL: try the host below.
    }
  }
  const host = (headers.get('x-forwarded-host') ?? headers.get('host'))?.split(',')[0]?.trim()
  if (!host || !HOST.test(host)) return null
  const local = host.startsWith('localhost') || host.startsWith('127.0.0.1')
  const protocol = headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ?? (local ? 'http' : 'https')
  return protocol === 'http' || protocol === 'https' ? `${protocol}://${host}` : null
}
```

Replace `src/lib/config/security.ts` with:

```ts
export type Header = { key: string; value: string }
export type SecurityOptions = { supabaseUrl: string; development: boolean }

const GOOGLE_ACCOUNTS = 'https://accounts.google.com'

/**
 * Static CSP, compatible with the Next 16 cache (cacheComponents/PPR).
 * Next emits inline scripts, so script-src needs 'unsafe-inline'.
 * A nonce-based CSP would require rendering everything dynamically (see spec, section 12).
 */
export function buildCsp({ supabaseUrl, development }: SecurityOptions): string {
  const supabase = new URL(supabaseUrl)
  const realtimeProtocol = supabase.protocol === 'https:' ? 'wss:' : 'ws:'
  const realtimeOrigin = `${realtimeProtocol}//${supabase.host}`

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'", ...(development ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', supabase.origin],
    'font-src': ["'self'"],
    'connect-src': ["'self'", supabase.origin, realtimeOrigin],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    // A form submitted before hydration gets a 303 from the Server Action. form-action also applies to
    // those redirects, so the Google sign-in chain (Supabase → Google) must be allowed.
    'form-action': ["'self'", supabase.origin, GOOGLE_ACCOUNTS],
    'frame-ancestors': ["'none'"],
  }

  return Object.entries(directives)
    .map(([directive, values]) => `${directive} ${values.join(' ')}`)
    .join('; ')
}

export function securityHeaders(options: SecurityOptions): Header[] {
  return [
    { key: 'Content-Security-Policy', value: buildCsp(options) },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  ]
}
```

- [ ] **Step 4: The sign-in and sign-out Server Actions**

Create `src/lib/auth/actions.ts`:

```ts
'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requestOrigin } from './origin'
import { RETURN_TO_COOKIE, RETURN_TO_COOKIE_PATH, safeReturnPath, signInPath } from './return-path'

/**
 * Starts Google sign-in (PKCE). The server client stores the code verifier in a cookie, so the
 * redirect response must carry it: that is why this is a Server Action and not a link.
 * The return path travels in an httpOnly cookie, so the redirect URL is always /auth/callback.
 */
export async function signInWithGoogle(form: FormData): Promise<void> {
  const returnTo = safeReturnPath(form.get('volver'))
  const cookieStore = await cookies()
  cookieStore.set(RETURN_TO_COOKIE, returnTo ?? '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: RETURN_TO_COOKIE_PATH,
    maxAge: returnTo ? 600 : 0,
  })

  const origin = requestOrigin(await headers())
  if (!origin) redirect(signInPath(returnTo, { failed: true }))

  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    // select_account: on a shared phone, the driver picks which Google account to use.
    options: { redirectTo: `${origin}/auth/callback`, queryParams: { prompt: 'select_account' } },
  })
  if (error || !data.url) {
    console.error(`[auth] could not start Google sign-in: ${error?.message ?? 'no URL'}`)
    redirect(signInPath(returnTo, { failed: true }))
  }
  redirect(data.url)
}

/** Signs out this device only (scope "local") and goes back to the public site. */
export async function signOut(): Promise<void> {
  const supabase = await createServerSupabaseClient()
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/')
}
```

- [ ] **Step 5: Shared components**

Create `src/components/forms/submit-button.tsx`:

```tsx
'use client'

import type { ComponentProps } from 'react'
import { useFormStatus } from 'react-dom'

const BUTTON_CLASS =
  'flex h-11 items-center justify-center rounded-lg bg-accent px-4 font-medium text-white disabled:opacity-60'

/**
 * Always type="submit". Disabled while the form is pending or when `disabled` is passed, and shows
 * `pendingLabel` meanwhile. Inside a `<form action>` it reads useFormStatus; forms that submit from
 * onSubmit (useFormAction) pass `pending` themselves. A passed className replaces the default one.
 */
export function SubmitButton({
  children,
  pendingLabel = 'Guardando…',
  pending,
  disabled,
  className,
  ...props
}: ComponentProps<'button'> & { pendingLabel?: string; pending?: boolean }) {
  const status = useFormStatus()
  const busy = pending ?? status.pending
  return (
    <button {...props} type="submit" disabled={busy || disabled} className={className ?? BUTTON_CLASS}>
      {busy ? pendingLabel : children}
    </button>
  )
}
```

Create `src/components/auth-page.tsx`:

```tsx
import Link from 'next/link'
import { APP_NAME } from '@/lib/config/app'

/** Frame of the pages outside a town and the dashboard: /ingresar, /registro and /reclamar. */
export function AuthPage({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="flex h-14 items-center px-4">
        <Link href="/" className="font-semibold">
          {APP_NAME}
        </Link>
      </header>
      <main id="contenido" className="flex flex-1 flex-col gap-4 px-4 pb-10">
        {title ? <h1 className="text-2xl font-semibold">{title}</h1> : null}
        {children}
      </main>
    </div>
  )
}
```

Create `src/components/google-sign-in.tsx`:

```tsx
import { SubmitButton } from '@/components/forms/submit-button'
import { signInWithGoogle } from '@/lib/auth/actions'

/** "Ingresar con Google" (spec 9.1). `returnTo` must already be a safe internal path. */
export function GoogleSignIn({ returnTo }: { returnTo: string | null }) {
  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="volver" value={returnTo ?? ''} />
      <SubmitButton
        pendingLabel="Abriendo Google…"
        className="flex h-11 w-full items-center justify-center rounded-lg bg-accent px-4 font-medium text-white disabled:opacity-60"
      >
        Ingresar con Google
      </SubmitButton>
    </form>
  )
}
```

- [ ] **Step 6: The sign-in page and the callback**

Create `src/app/ingresar/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { GoogleSignIn } from '@/components/google-sign-in'
import { Skeleton } from '@/components/skeleton'
import { resolveDestination } from '@/lib/auth/destination'
import { safeReturnPath } from '@/lib/auth/return-path'
import { currentUser } from '@/lib/auth/session'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Ingresar', robots: { index: false, follow: false } }

type Props = PageProps<'/ingresar'>

export default function SignInPage({ searchParams }: Props) {
  return (
    <AuthPage title="Ingresar">
      <p>Para conductores y administración. Para pedir un remis no necesitás cuenta.</p>
      <Suspense fallback={<Skeleton className="h-11" />}>
        <SignInOptions searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  )
}

async function SignInOptions({ searchParams }: Pick<Props, 'searchParams'>) {
  const search = await searchParams
  const returnTo = safeReturnPath(search.volver)
  const user = await currentUser()
  // Already signed in: same redirect by case as after the OAuth callback (spec 6).
  if (user) redirect(await resolveDestination(await createServerSupabaseClient(), user.id, returnTo))

  return (
    <div className="flex flex-col gap-3">
      {search.error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-900">
          No pudimos iniciar sesión con Google. Probá de nuevo.
        </p>
      ) : null}
      <GoogleSignIn returnTo={returnTo} />
    </div>
  )
}
```

Create `src/app/auth/callback/route.ts`:

```ts
import { NextResponse, type NextRequest } from 'next/server'
import { resolveDestination } from '@/lib/auth/destination'
import { RETURN_TO_COOKIE, RETURN_TO_COOKIE_PATH, safeReturnPath, signInPath } from '@/lib/auth/return-path'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * Google comes back here with `?code=` (PKCE). The code is exchanged for a session (the server client
 * writes the httpOnly cookies) and the user is redirected by case (spec 6). On any failure: /ingresar?error=1.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const flowId = request.nextUrl.searchParams.get('sb_flow_id')
  const returnTo = safeReturnPath(request.cookies.get(RETURN_TO_COOKIE)?.value)

  let destination = signInPath(returnTo, { failed: true })
  if (code) {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined)
    if (error) console.error(`[auth/callback] could not exchange the code: ${error.code ?? error.message}`)
    else destination = await resolveDestination(supabase, data.user.id, returnTo)
  }

  const response = NextResponse.redirect(new URL(destination, request.url))
  response.cookies.set(RETURN_TO_COOKIE, '', { path: RETURN_TO_COOKIE_PATH, maxAge: 0 })
  // It carries the session cookies: no CDN may cache it.
  response.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0')
  return response
}
```

- [ ] **Step 7: E2E (they run in CI after the push)**

Create `e2e/auth.spec.ts`:

```ts
import { expect, test } from '@playwright/test'

test('a failed Google sign-in comes back to /ingresar with the error', async ({ page }) => {
  await page.goto('/auth/callback?error=access_denied')
  await expect(page).toHaveURL(/\/ingresar\?error=1$/)
  await expect(page.getByText('No pudimos iniciar sesión con Google. Probá de nuevo.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ingresar con Google' })).toBeVisible()
})

test('the public site never sets cookies', async ({ page, context }) => {
  await page.goto('/totoras')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await context.cookies()).toEqual([])
})
```

- [ ] **Step 8: Verify locally**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
pnpm start --port 3100 &
until curl -s -o /dev/null http://localhost:3100/totoras; do sleep 1; done
curl -s http://localhost:3100/ingresar | grep -o 'Ingresar con Google' | head -1
curl -s -D - -o /dev/null http://localhost:3100/auth/callback | grep -iE '^(HTTP|location|cache-control|set-cookie)'
curl -s -D - -o /dev/null http://localhost:3100/totoras | grep -io "form-action[^;]*"
pkill -f 'next start --port 3100'
```

Expected:
- `Tests  295 passed (295)`; no lint or type errors; the build lists `◐ /ingresar` and `ƒ /auth/callback`.
- `Ingresar con Google`.
- `HTTP/1.1 307 Temporary Redirect`, `location: http://localhost:3100/ingresar?error=1`, `cache-control: private, no-cache, no-store, must-revalidate, max-age=0` and `set-cookie: rumbo-return-to=; Path=/auth/callback; Max-Age=0`.
- `form-action 'self' https://ejjgrdyhofrtdidqnjfp.supabase.co https://accounts.google.com`.

The real Google round trip is checked in task 6, once the provider is configured.

- [ ] **Step 9: Commit**

```bash
git add src/lib/auth src/lib/config src/components src/app/ingresar src/app/auth e2e/auth.spec.ts
git commit -m "feat(auth): sign in with Google through Supabase Auth (PKCE)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

### Task 6 (superseded, do not implement): Auth configuration of the development project (user steps)

> Replaced by the update before task 5: the development project's Auth settings are code (`supabase/config.jsonc`) and were pushed with `supabase config push`. There is no Google OAuth client.

Google sign-in needs an OAuth client in Google Cloud and the Google provider enabled in the **development** Supabase project. These are dashboard actions with credentials: **the user does them, or the agent does them only after the user confirms each one.** Nothing changes in the repo.

`supabase config push` is **not** used: `supabase/config.jsonc` describes the old local stack (ports, `site_url`, storage limits…), and the CLI pushes every property the file declares, so it would overwrite unrelated settings of the cloud project. The production project is configured in plan 5.

**Interfaces:**
- Produces: in `rumbo-desarrollo` (ref `ejjgrdyhofrtdidqnjfp`), Google provider on, password sign-in on (only the seeded users can use it), Site URL `http://localhost:3000` and redirect allow list `http://localhost:3000/**`.

- [ ] **Step 1 (user): Create the Google OAuth client**

In Google Cloud Console → "Google Auth Platform":
1. Branding: app name "Rumbo (desarrollo)", support email of the user.
2. Audience: "External", publishing status **Testing**. Add as test users the Google accounts that will sign in during development (while in Testing, nobody else can).
3. Data access: scopes `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` (nothing sensitive, so no verification is needed).
4. Clients → "Create client" → "Web application", name "Rumbo desarrollo":
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `https://ejjgrdyhofrtdidqnjfp.supabase.co/auth/v1/callback`
5. Keep the client ID and secret at hand. **Do not paste them into any repo file or chat.**

- [ ] **Step 2 (user, or the agent with confirmation): Enable the provider in Supabase**

In the Supabase dashboard, project `rumbo-desarrollo`:
1. Authentication → Sign In / Providers → **Google**: enable it, paste the client ID and the secret, leave "Skip nonce check" off, save.
2. Authentication → Sign In / Providers → **Email**: leave it enabled with "Confirm email" on. It is what lets the E2E test users sign in with a password (spec 9.1). With "Confirm email" on, a stranger who signs up with an email cannot sign in, because the default mailer only delivers to the organization's members. Production disables it (plan 5).
3. Authentication → URL Configuration: Site URL `http://localhost:3000`; Redirect URLs: add `http://localhost:3000/**`. The Vercel preview pattern (`https://*-<team>.vercel.app/**`) is added in plan 5.

- [ ] **Step 3: Try the real sign-in**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm dev
```

In the browser, open `http://localhost:3000/ingresar`, press "Ingresar con Google" and pick an account added as test user. Expected:
- Google shows the account picker ("prompt=select_account") and returns through `/auth/callback`.
- The browser lands on `/registro` (a new account has no driver profile; the page exists from task 9, until then the URL is enough).
- DevTools → Application → Cookies → `http://localhost:3000`: the `sb-ejjgrdyhofrtdidqnjfp-auth-token` cookie (maybe split in `.0`, `.1`) is **HttpOnly** and SameSite=Lax; `rumbo-return-to` is gone.
- Opening `http://localhost:3000/ingresar?volver=/panel` while signed in redirects to `/panel`.

If Google answers `redirect_uri_mismatch`, the URI in step 1.4 does not match exactly. If Supabase redirects to `http://localhost:3000/?code=…` instead of `/auth/callback`, the redirect URL of step 2.3 is missing.

- [ ] **Step 4: Nothing to commit**

The configuration lives in Google Cloud and Supabase. Write down in the plan 3 PR description that the development project has the Google provider on.

---

### Task 7: E2E test users and the password sign-in helper

Contract section 6. Playwright cannot go through Google, so the development project keeps password sign-in for three seeded users. The password comes from `E2E_PASSWORD` and is never written in the repo.

**Files:**
- Modify: `supabase/seed.sql`, `scripts/seed.mjs`, `.env.db.example`, `CLAUDE.md`
- Create: `e2e/support/session.ts`
- Modify: `e2e/auth.spec.ts`

**Interfaces:**
- Consumes: `connectDev` (`scripts/lib/connection.mjs`), `createServerClient` (`@supabase/ssr`).
- Produces:
  - Users `admin@test.local` (admin, no driver, id `…00a1`), `ana@test.local` (owner of `ana-perez`, id `…00a2`), `new@test.local` (no driver, id `…00a3`).
  - Fake driver `julian-rios` ("Julián Ríos"): active, hidden, no consent, no account (the invitation E2E claims it, task 10). The duty shift rotation still covers only the first 9 drivers.
  - `e2e/support/session.ts`: `type TestUser = 'admin' | 'ana' | 'new'`, `signIn(page: Page, who: TestUser): Promise<void>`.

- [ ] **Step 1: The password in `.env.db`**

Append to `.env.db.example`:

```bash
# Password of the E2E test users (admin@test.local, ana@test.local, new@test.local), development only.
# `pnpm db:seed` creates them with it and Playwright signs in with it. Use a long random value:
#   node -e "console.log(require('node:crypto').randomBytes(24).toString('base64url'))"
E2E_PASSWORD=
```

Generate the password into the real `.env.db` without printing it (only if it is not there yet):

```bash
cd /Users/tonchi/Desktop/Projects/transporte
grep -q '^E2E_PASSWORD=' .env.db || printf 'E2E_PASSWORD=%s\n' "$(node -e "process.stdout.write(require('node:crypto').randomBytes(24).toString('base64url'))")" >> .env.db
grep -c '^E2E_PASSWORD=' .env.db
```

Expected: `1`.

- [ ] **Step 2: The seed creates the users**

In `supabase/seed.sql`, right after the `truncate … cascade;` line, add:

```sql
-- E2E test users (contract of plans 3-4, section 6), signed in with a password,
-- which is enabled only in the development project (spec 9.1). The password
-- comes from E2E_PASSWORD through set_config('rumbo.e2e_password', ...) in
-- scripts/seed.mjs: it is never written in the repo. Without it, the users are
-- not created and the rest of the seed loads the same.
--   admin@test.local: admin, no driver.
--   ana@test.local:   owner of ana-perez (linked further down).
--   new@test.local:   no driver (self-registration and invitation E2E).
do $$
declare
  v_password text := nullif(current_setting('rumbo.e2e_password', true), '');
  v_user record;
begin
  if v_password is null then
    raise notice 'E2E_PASSWORD is not set: the E2E test users were not created';
    return;
  end if;

  for v_user in
    select * from (values
      ('00000000-0000-4000-8000-0000000000a1'::uuid, 'admin@test.local'),
      ('00000000-0000-4000-8000-0000000000a2'::uuid, 'ana@test.local'),
      ('00000000-0000-4000-8000-0000000000a3'::uuid, 'new@test.local')
    ) as test_user(id, email)
  loop
    -- The token columns must be '' (not null): Supabase Auth cannot read nulls there.
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_user.id, 'authenticated', 'authenticated', v_user.email,
      extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', ''
    )
    on conflict (id) do update
      set email = excluded.email,
          encrypted_password = excluded.encrypted_password,
          email_confirmed_at = excluded.email_confirmed_at,
          updated_at = now();

    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      v_user.id::text, v_user.id,
      jsonb_build_object('sub', v_user.id::text, 'email', v_user.email, 'email_verified', true),
      'email', now(), now(), now()
    )
    on conflict (provider_id, provider) do nothing;
  end loop;

  -- on_auth_user_created made the profiles (role driver); roles are only changed through SQL.
  update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000000a1';
  update public.profiles set role = 'driver'
   where id in ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a3');
end $$;
```

Replace the comment `-- Fake drivers (8 visible and 1 hidden without consent)` with:

```sql
-- Fake drivers: 8 visible and 2 hidden without consent. Julián Ríos is the
-- admin-created driver that the invitation E2E claims (scripts/e2e-fixtures.mjs).
```

Replace the last row of that insert (Iván Molina, ending in `;`) with these two rows and the link to Ana's user:

```sql
  ('00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000001', 'ivan-molina', 'Iván Molina', '+5493476000109', null, 'Fiat', 'Siena', 'Verde', 4, 'active', false, 'admin', null),
  ('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000001', 'julian-rios', 'Julián Ríos', '+5493476000110', null, 'Renault', 'Kangoo', 'Blanco', 4, 'active', false, 'admin', null);

-- Ana's profile belongs to the E2E user ana@test.local (nothing happens if the user was not created).
update public.drivers d
   set user_id = u.id
  from auth.users u
 where u.email = 'ana@test.local' and d.slug = 'ana-perez';
```

Replace the comment above the duty shift rotation (`-- Duty shifts: rotation over the 9 drivers…`, two lines) with:

```sql
-- Duty shifts: rotation over the first 9 drivers by slug (Julián Ríos, the 10th,
-- has none), from one week ago to two months ahead (always covers the current
-- shift, including day 1 before 06:00)
```

Replace `scripts/seed.mjs` with:

```js
// Reloads the FAKE data from supabase/seed.sql into the DEVELOPMENT database.
// The seed empties the data tables and inserts everything again in a single transaction.
// With E2E_PASSWORD (in .env.db or the CI secrets) it also creates the E2E test users.
import { readFileSync } from 'node:fs'
import { connectDev } from './lib/connection.mjs'

const sql = readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8')
const client = await connectDev()
try {
  // The E2E users' password travels as a session setting, never inside the SQL text (seed.sql reads it).
  await client.query(`select set_config('rumbo.e2e_password', $1, false)`, [process.env.E2E_PASSWORD ?? ''])
  await client.query(sql)
  const { rows } = await client.query(
    `select (select count(*) from public.drivers)::int as drivers,
            (select count(*) from public.duty_shifts)::int as duty_shifts,
            (select count(*) from public.availabilities)::int as availabilities,
            (select count(*) from auth.users where email like '%@test.local')::int as test_users`,
  )
  const [counts] = rows
  console.log(
    `Fake data loaded: ${counts.drivers} drivers, ${counts.duty_shifts} duty shifts, ${counts.availabilities} availabilities, ${counts.test_users} E2E test users.`,
  )
  if (!process.env.E2E_PASSWORD) console.warn('E2E_PASSWORD is not set: the E2E test users were not created.')
} catch (error) {
  await client.query('rollback').catch(() => {})
  console.error(`Could not seed: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
} finally {
  await client.end()
}
```

- [ ] **Step 3: Reload the fake data and check the password sign-in**

```bash
pnpm db:seed
node --env-file=.env.local --env-file=.env.db -e "
const { createClient } = require('@supabase/supabase-js')
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
Promise.all(['admin', 'ana', 'new'].map((who) => supabase.auth.signInWithPassword({ email: who + '@test.local', password: process.env.E2E_PASSWORD })))
  .then((results) => console.log(results.map(({ error }) => (error ? 'error: ' + error.message : 'ok')).join(' ')))
"
pnpm db:test
```

Expected: `Fake data loaded: 10 drivers, 136 duty shifts, 2 availabilities, 3 E2E test users.`, then `ok ok ok`, then `131 tests passed, 0 file(s) with failures.` (pgTAP truncates inside its own transaction and does not touch the seed).

If the sign-in answers `Database error querying schema`, one of the `auth.users` token columns ended up null: the insert in the seed must set them to `''`.

- [ ] **Step 4: The sign-in helper for Playwright**

Create `e2e/support/session.ts`:

```ts
import { createServerClient } from '@supabase/ssr'
import { test, type Page } from '@playwright/test'

export type TestUser = 'admin' | 'ana' | 'new'

const EMAILS: Record<TestUser, string> = {
  admin: 'admin@test.local',
  ana: 'ana@test.local',
  new: 'new@test.local',
}

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing ${name} for the E2E sign-in`)
  return value
}

/**
 * Signs in a seeded test user (supabase/seed.sql) with a password, which is enabled only in the
 * development project (spec 9.1), and gives the browser the session cookies exactly as
 * @supabase/ssr encodes them, as if they came from the OAuth callback.
 */
export async function signIn(page: Page, who: TestUser): Promise<void> {
  const cookies: { name: string; value: string }[] = []
  const supabase = createServerClient(required('NEXT_PUBLIC_SUPABASE_URL'), required('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'), {
    cookies: {
      getAll: () => [],
      setAll: (toSet) => {
        for (const { name, value } of toSet) if (value) cookies.push({ name, value })
      },
    },
  })
  const { error } = await supabase.auth.signInWithPassword({ email: EMAILS[who], password: required('E2E_PASSWORD') })
  if (error) throw new Error(`Could not sign in ${EMAILS[who]}: ${error.message}`)
  if (cookies.length === 0) throw new Error('The sign-in did not produce session cookies')

  const url = test.info().project.use.baseURL
  if (!url) throw new Error('playwright.config.ts has no baseURL')
  await page.context().addCookies(cookies.map((cookie) => ({ ...cookie, url, httpOnly: true, sameSite: 'Lax' as const })))
}
```

In `e2e/auth.spec.ts`, add `import { signIn } from './support/session'` after the `@playwright/test` import, and append:

```ts
test('a signed-in driver who opens /ingresar goes to the dashboard (spec 6)', async ({ page }) => {
  await signIn(page, 'ana')
  await page.goto('/ingresar')
  await expect(page).toHaveURL(/\/panel$/)
})

test('the admin goes to /admin/conductores (spec 6)', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/ingresar')
  await expect(page).toHaveURL(/\/admin\/conductores$/)
})
```

- [ ] **Step 5: Document the variable**

In `CLAUDE.md`, replace the line `  - \`pnpm db:seed\`: reloads the fake data (truncates first).` with:

```markdown
  - `pnpm db:seed`: reloads the fake data (truncates first). With `E2E_PASSWORD` in `.env.db` it also creates the E2E test users (`admin@test.local`, `ana@test.local`, `new@test.local`).
```

- [ ] **Step 6 (with confirmation): The CI secret**

`.github/workflows/ci.yml` already passes `E2E_PASSWORD: ${{ secrets.E2E_PASSWORD }}` to the `e2e` job, which runs `pnpm db:seed` before Playwright, so the users exist in every run. Only the secret is missing. After the user confirms, load it without printing it:

```bash
grep -n 'E2E_PASSWORD' .github/workflows/ci.yml
gh secret list | grep -q '^E2E_PASSWORD' || printf %s "$(grep '^E2E_PASSWORD=' .env.db | cut -d= -f2-)" | gh secret set E2E_PASSWORD
gh secret list | grep E2E_PASSWORD
```

Expected: the workflow line in the `e2e` job's `env`, and `E2E_PASSWORD` in the secret list (name only). Plan 5 also adds it as a Dependabot secret.

- [ ] **Step 7: Verify and commit**

```bash
pnpm lint && pnpm typecheck && pnpm test
git add supabase/seed.sql scripts/seed.mjs .env.db.example CLAUDE.md e2e/support/session.ts e2e/auth.spec.ts
git commit -m "test(e2e): add the E2E test users and the password sign-in helper

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Expected: no lint or type errors; `Tests  295 passed (295)`.

---

### Task 8: Dashboard shell and availability

`/panel` with its own layout and bottom navigation, the driver's status notice, and "Estoy disponible" for 1 h, 2 h, 4 h or until the shift change, plus "Ya no estoy disponible" (spec 6 and 8.2).

**Before writing code:** read `02-guides/authentication.md` (sections "Layouts and auth checks" and "Server Actions") and `03-api-reference/04-functions/updateTag.md`.

**Files:**
- Create: `src/lib/auth/driver.ts`, `src/lib/data/panel.ts`, `src/components/forms/result-notice.tsx`
- Modify: `src/lib/domain/availability.ts`, `src/lib/domain/availability.test.ts`, `src/lib/domain/navigation.ts`, `src/lib/domain/navigation.test.ts`
- Create: `src/lib/validation/availability.ts`, `src/lib/validation/availability.test.ts`
- Create: `src/app/panel/layout.tsx`, `src/app/panel/error.tsx`, `src/app/panel/panel-navigation.tsx`, `src/app/panel/status-notice.tsx`
- Create: `src/app/panel/page.tsx`, `src/app/panel/actions.ts`, `src/app/panel/availability-control.tsx`
- Create: `e2e/driver-dashboard.spec.ts`; Modify: `e2e/auth.spec.ts`, `e2e/realtime.spec.ts`

**Interfaces:**
- Consumes: `requireUser`, `userFromClient`, `currentUser` (task 4), `failure`, `failureFromPostgres`, `failureFromZod`, `isFailure`, `success`, `invalidateAvailability` (task 2), `signOut` (task 5), `toTown` (`@/lib/data/mappers`), `computeAvailableUntil`, `isAvailable`, `serverNow`, `shortTime`, `EmptyState`, `Skeleton`, `signIn` (task 7).
- Produces:
  - `@/lib/auth/driver`: `type DriverStatus`, `type OwnDriver` (`id, slug, name, photoPath, phone, whatsapp, bio, vehicle, services: string[], status, visible, town: Town`), `getOwnDriver(userId): Promise<OwnDriver | null>` (React `cache`), `requireDriver(returnTo): Promise<{ user; driver }>` (no session → `/ingresar?volver=…`, no driver → `/registro`), `canBeAvailable(driver): boolean`, `type DriverActionContext = { supabase, user, driverId, status, visible, town }`, `driverForAction(): Promise<DriverActionContext | ActionResult<never>>` (suspended → `forbidden`).
  - `@/lib/data/panel`: `getOwnAvailability(driverId): Promise<string | null>` (tasks 12 and 13 add more readers).
  - `@/components/forms/result-notice`: `ResultNotice({ result, success }: { result: ActionResult<unknown> | null; success?: string })` (contract 5, as agreed with plan 4).
  - `@/lib/domain/availability`: `isAvailabilityOption(value): value is AvailabilityOption`.
  - `@/lib/domain/navigation`: `PANEL_SECTIONS`, `type PanelSection`, `activePanelSection(path): PanelSection | null`.
  - `@/lib/validation/availability`: `availabilityChoiceSchema`, `type AvailabilityChoice` (`AvailabilityOption | 'off'`), `readAvailabilityForm(form)`.
  - `updateAvailability(previous, form): Promise<ActionResult>` (`src/app/panel/actions.ts`).

- [ ] **Step 1: Write the failing tests**

Replace `src/lib/domain/availability.test.ts` with:

```ts
import { describe, expect, it } from 'vitest'
import { computeAvailableUntil, isAvailabilityOption, isAvailable } from './availability'
import type { ShiftConfig } from './shifts'

const TOTORAS: ShiftConfig = {
  timeZone: 'America/Argentina/Buenos_Aires',
  dayShiftStart: '06:00',
  nightShiftStart: '22:00',
}

describe('computeAvailableUntil', () => {
  const noon = new Date('2026-11-29T15:00:00Z') // 12:00 in Argentina

  it.each([
    ['1h', '2026-11-29T16:00:00.000Z'],
    ['2h', '2026-11-29T17:00:00.000Z'],
    ['4h', '2026-11-29T19:00:00.000Z'],
    ['until-shift-change', '2026-11-30T01:00:00.000Z'],
  ] as const)('%s from noon', (option, expected) => {
    expect(computeAvailableUntil(option, noon, TOTORAS).toISOString()).toBe(expected)
  })

  it('at night, "until the shift change" ends at 06:00', () => {
    const elevenPm = new Date('2026-11-30T02:00:00Z') // 23:00 in Argentina
    expect(computeAvailableUntil('until-shift-change', elevenPm, TOTORAS).toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })

  it('never exceeds 12 hours', () => {
    const longDay = { ...TOTORAS, nightShiftStart: '23:30' }
    const sixAm = new Date('2026-11-29T09:00:00Z') // 06:00; the change would be in 17.5 h
    expect(computeAvailableUntil('until-shift-change', sixAm, longDay).toISOString()).toBe('2026-11-29T21:00:00.000Z')
  })
})

describe('isAvailable', () => {
  const now = new Date('2026-11-29T15:00:00Z')

  it('without a date is not available', () => {
    expect(isAvailable(null, now)).toBe(false)
  })

  it('with a future date is available', () => {
    expect(isAvailable(new Date('2026-11-29T15:00:01Z'), now)).toBe(true)
  })

  it('if it expires right now it is no longer available', () => {
    expect(isAvailable(new Date('2026-11-29T15:00:00Z'), now)).toBe(false)
  })

  it('accepts the ISO strings Postgres returns', () => {
    expect(isAvailable('2026-11-29T18:00:00+00:00', now)).toBe(true)
  })

  it('an invalid string is not available', () => {
    expect(isAvailable('not-a-date', now)).toBe(false)
  })
})

describe('isAvailabilityOption', () => {
  it('accepts only the four options', () => {
    expect(['1h', '2h', '4h', 'until-shift-change'].every(isAvailabilityOption)).toBe(true)
    expect(isAvailabilityOption('off')).toBe(false)
    expect(isAvailabilityOption(null)).toBe(false)
  })
})
```

Replace `src/lib/domain/navigation.test.ts` with:

```ts
import { describe, expect, it } from 'vitest'
import { activePanelSection, activeSection, sectionPath } from './navigation'

describe('activeSection', () => {
  it.each([
    ['/totoras', ''],
    ['/totoras/', ''],
    ['/totoras/guardias', 'guardias'],
    ['/totoras/conductores', 'conductores'],
    ['/totoras/conductores/ana-perez', 'conductores'],
    ['/totoras/viajes', 'viajes'],
    ['/totoras/tarifas', 'tarifas'],
  ])('%s → "%s"', (path, expected) => {
    expect(activeSection(path, 'totoras')).toBe(expected)
  })

  it('returns null outside the sections or the town', () => {
    expect(activeSection('/totoras/otra-cosa', 'totoras')).toBeNull()
    expect(activeSection('/rosario/guardias', 'totoras')).toBeNull()
  })
})

describe('sectionPath', () => {
  it('builds the path of each section', () => {
    expect(sectionPath('totoras', '')).toBe('/totoras')
    expect(sectionPath('totoras', 'viajes')).toBe('/totoras/viajes')
  })
})

describe('activePanelSection', () => {
  it.each([
    ['/panel', '/panel'],
    ['/panel/', '/panel'],
    ['/panel/perfil', '/panel/perfil'],
    ['/panel/viajes', '/panel/viajes'],
    ['/panel/guardias', '/panel/guardias'],
  ])('%s → %s', (path, expected) => {
    expect(activePanelSection(path)).toBe(expected)
  })

  it('outside the dashboard there is no active section', () => {
    expect(activePanelSection('/totoras')).toBeNull()
    expect(activePanelSection('/panelito')).toBeNull()
  })
})
```

Create `src/lib/validation/availability.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { readAvailabilityForm } from './availability'

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.append(name, value)
  return data
}

describe('readAvailabilityForm', () => {
  it.each(['1h', '2h', '4h', 'until-shift-change', 'off'])('accepts %s', (option) => {
    expect(readAvailabilityForm(form({ option })).data).toBe(option)
  })

  it('rejects anything else', () => {
    expect(readAvailabilityForm(form({ option: '24h' })).success).toBe(false)
    expect(readAvailabilityForm(form({})).success).toBe(false)
  })
})
```

```bash
pnpm test src/lib/domain src/lib/validation/availability.test.ts
```

Expected: FAIL: `isAvailabilityOption is not a function`, `activePanelSection is not a function`, and `./availability` (validation) does not exist.

- [ ] **Step 2: Domain and validation**

Append to `src/lib/domain/availability.ts`:

```ts
export function isAvailabilityOption(value: unknown): value is AvailabilityOption {
  return typeof value === 'string' && (AVAILABILITY_OPTIONS as readonly string[]).includes(value)
}
```

Append to `src/lib/domain/navigation.ts`:

```ts
/** Driver dashboard sections (bottom navigation of /panel). The hrefs are user-visible, in Spanish. */
export const PANEL_SECTIONS = [
  { href: '/panel', label: 'Estado' },
  { href: '/panel/perfil', label: 'Perfil' },
  { href: '/panel/tarifas', label: 'Tarifas' },
  { href: '/panel/viajes', label: 'Viajes' },
  { href: '/panel/guardias', label: 'Guardias' },
] as const

export type PanelSection = (typeof PANEL_SECTIONS)[number]['href']

export function activePanelSection(path: string): PanelSection | null {
  const clean = path.replace(/\/+$/, '')
  if (clean === '/panel') return '/panel'
  return PANEL_SECTIONS.find((section) => section.href !== '/panel' && (clean === section.href || clean.startsWith(`${section.href}/`)))?.href ?? null
}
```

Create `src/lib/validation/availability.ts`:

```ts
import { z } from 'zod'
import { AVAILABILITY_OPTIONS } from '@/lib/domain/availability'

/** The option buttons send `option` = 1h | 2h | 4h | until-shift-change; "Ya no estoy disponible" sends `off`. */
export const availabilityChoiceSchema = z.enum([...AVAILABILITY_OPTIONS, 'off'], { error: 'Elegí por cuánto tiempo.' })
export type AvailabilityChoice = z.infer<typeof availabilityChoiceSchema>

export function readAvailabilityForm(form: FormData) {
  return availabilityChoiceSchema.safeParse(form.get('option'))
}
```

```bash
pnpm test
```

Expected: `Tests  308 passed (308)`.

- [ ] **Step 3: The driver's own profile and the dashboard reads**

Create `src/lib/auth/driver.ts`:

```ts
import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { failure, failureFromPostgres, type ActionResult } from '@/lib/actions/result'
import { toTown } from '@/lib/data/mappers'
import type { Town, Vehicle } from '@/lib/data/types'
import { createServerSupabaseClient, type ServerSupabaseClient } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/database.types'
import { requireUser, userFromClient, type User } from './session'

export type DriverStatus = Database['public']['Enums']['driver_status']

/** The signed-in user's own driver profile, as the dashboard shows it. */
export type OwnDriver = {
  id: string
  slug: string
  name: string
  photoPath: string | null
  phone: string
  whatsapp: string | null
  bio: string | null
  vehicle: Vehicle
  /** Catalog slugs. */
  services: string[]
  status: DriverStatus
  visible: boolean
  town: Town
}

const OWN_DRIVER_SELECT =
  'id, slug, name, photo_path, phone, whatsapp, bio, vehicle_make, vehicle_model, vehicle_color, vehicle_seats, status, visible, driver_services(services(slug)), towns(id, slug, name, province, time_zone, day_shift_start, night_shift_start)' as const

/** RLS lets each driver read their own row ("drivers: each driver reads their own"). */
export const getOwnDriver = cache(async (userId: string): Promise<OwnDriver | null> => {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('drivers').select(OWN_DRIVER_SELECT).eq('user_id', userId).maybeSingle()
  if (error) throw new Error(`Could not read the own driver: ${error.message}`)
  if (!data) return null
  return {
    id: data.id,
    slug: data.slug,
    name: data.name,
    photoPath: data.photo_path,
    phone: data.phone,
    whatsapp: data.whatsapp,
    bio: data.bio,
    vehicle: { make: data.vehicle_make, model: data.vehicle_model, color: data.vehicle_color, seats: data.vehicle_seats },
    services: data.driver_services.flatMap(({ services }) => (services ? [services.slug] : [])),
    status: data.status,
    visible: data.visible,
    town: toTown(data.towns),
  }
})

/** For dashboard pages: no session → /ingresar?volver=…; no driver profile → /registro. */
export async function requireDriver(returnTo: string): Promise<{ user: User; driver: OwnDriver }> {
  const user = await requireUser(returnTo)
  const driver = await getOwnDriver(user.id)
  if (!driver) redirect('/registro')
  return { user, driver }
}

/** Only an active, visible driver shows up as available (spec 7, availabilities). */
export function canBeAvailable(driver: { status: DriverStatus; visible: boolean }): boolean {
  return driver.status === 'active' && driver.visible
}

export type DriverActionContext = {
  supabase: ServerSupabaseClient
  user: User
  driverId: string
  status: DriverStatus
  visible: boolean
  town: Town
}

/**
 * For Server Actions: checks the session again (contract, section 1) and returns the driver who can
 * write, or the failure to return. RLS blocks the same cases; this gives the Spanish message.
 */
export async function driverForAction(): Promise<DriverActionContext | ActionResult<never>> {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', 'Tu sesión venció. Volvé a ingresar.')
  const { data, error } = await supabase
    .from('drivers')
    .select('id, status, visible, towns(id, slug, name, province, time_zone, day_shift_start, night_shift_start)')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) return failureFromPostgres(error)
  if (!data) return failure('forbidden', 'Primero completá tu registro como conductor.')
  if (data.status === 'suspended') return failure('forbidden', 'Tu cuenta está suspendida: no podés hacer cambios.')
  return { supabase, user, driverId: data.id, status: data.status, visible: data.visible, town: toTown(data.towns) }
}
```

Create `src/lib/data/panel.ts`:

```ts
import 'server-only'
import { createServerSupabaseClient } from '@/lib/supabase/server'

// Dashboard reads: with the session (RLS shows the driver their own rows even when the profile is
// hidden or pending) and never cached. The public, cached reads stay in the other files of this folder.

/** available_until of the own availability, or null. The page compares it with the request time. */
export async function getOwnAvailability(driverId: string): Promise<string | null> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('availabilities').select('available_until').eq('driver_id', driverId).maybeSingle()
  if (error) throw new Error(`Could not read the own availability: ${error.message}`)
  return data?.available_until ?? null
}
```

- [ ] **Step 4: Result notice**

Create `src/components/forms/result-notice.tsx`:

```tsx
import type { ActionResult } from '@/lib/actions/result'

/** Result of the last submission: success in a polite status, errors in an alert (spec 11). */
export function ResultNotice({ result, success }: { result: ActionResult<unknown> | null; success?: string }) {
  if (!result) return null
  if (result.ok) {
    return success ? (
      <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-900">
        {success}
      </p>
    ) : null
  }
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-900">
      {result.error.message}
    </p>
  )
}
```

- [ ] **Step 5: The dashboard layout**

Create `src/app/panel/panel-navigation.tsx`:

```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { activePanelSection, PANEL_SECTIONS } from '@/lib/domain/navigation'

/** Bottom navigation of the dashboard, within thumb reach (mobile first). */
export function PanelNavigation() {
  const active = activePanelSection(usePathname())
  return (
    <nav
      aria-label="Panel"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-black/10 bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {PANEL_SECTIONS.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={active === href ? 'page' : undefined}
              className="flex h-16 items-center justify-center text-sm aria-[current=page]:font-semibold aria-[current=page]:text-accent"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
```

Create `src/app/panel/status-notice.tsx`:

```tsx
import type { DriverStatus } from '@/lib/auth/driver'

const NOTICES = {
  pending: {
    title: 'Tu perfil está en revisión',
    text: 'Cuando la administración lo apruebe, vas a aparecer en el sitio. Mientras tanto podés completar tus datos y tus tarifas.',
  },
  suspended: {
    title: 'Tu cuenta está suspendida',
    text: 'No aparecés en el sitio y no podés hacer cambios. Hablá con la administración.',
  },
  hidden: {
    title: 'Tu perfil no está publicado',
    text: 'Por ahora no aparecés en el sitio. Hablá con la administración para publicarlo.',
  },
} as const

/** Why the driver does not show up on the public site, if that is the case (spec 8.5 and 9.4). */
export function StatusNotice({ status, visible }: { status: DriverStatus; visible: boolean }) {
  const notice = status === 'active' ? (visible ? null : NOTICES.hidden) : NOTICES[status]
  if (!notice) return null
  return (
    <div role="status" className="mt-4 rounded-2xl border border-accent/30 bg-accent/5 p-4">
      <p className="font-semibold">{notice.title}</p>
      <p className="mt-1 text-sm">{notice.text}</p>
    </div>
  )
}
```

Create `src/app/panel/layout.tsx`:

```tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { signOut } from '@/lib/auth/actions'
import { getOwnDriver } from '@/lib/auth/driver'
import { currentUser } from '@/lib/auth/session'
import { APP_NAME } from '@/lib/config/app'
import { PanelNavigation } from './panel-navigation'
import { StatusNotice } from './status-notice'

export const metadata: Metadata = {
  title: { default: 'Mi panel', template: `%s · Mi panel · ${APP_NAME}` },
  robots: { index: false, follow: false },
}

/**
 * The layout does not authorize: layouts do not re-render on navigation (Next guide "Authentication").
 * Each page calls requireDriver() and each Server Action driverForAction().
 */
export default function PanelLayout({ children }: LayoutProps<'/panel'>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-background focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="flex h-14 items-center justify-between gap-2 px-4">
        <Link href="/panel" className="font-semibold">
          {APP_NAME}
          <span className="font-normal opacity-70"> · Mi panel</span>
        </Link>
        <form action={signOut}>
          <button type="submit" className="h-11 px-2 text-sm underline">
            Salir
          </button>
        </form>
      </header>
      <main id="contenido" className="flex-1 px-4 pb-28">
        <Suspense fallback={null}>
          <DriverStatus />
        </Suspense>
        {children}
      </main>
      <PanelNavigation />
    </div>
  )
}

async function DriverStatus() {
  const user = await currentUser()
  const driver = user ? await getOwnDriver(user.id) : null
  return driver ? <StatusNotice status={driver.status} visible={driver.visible} /> : null
}
```

Create `src/app/panel/error.tsx`:

```tsx
'use client'

import Link from 'next/link'

// Never show the raw error (spec, section 11): only a message and the actions.
export default function PanelError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section role="alert" className="py-10">
      <h1 className="text-xl font-semibold">Algo salió mal</h1>
      <p className="mt-2">No pudimos cargar tu panel. Probá de nuevo en unos segundos.</p>
      <div className="mt-4 flex gap-4">
        <button type="button" onClick={() => retry()} className="h-11 rounded-lg bg-accent px-4 text-white">
          Reintentar
        </button>
        <Link href="/panel" className="flex h-11 items-center px-4 underline">
          Volver al panel
        </Link>
      </div>
    </section>
  )
}
```

- [ ] **Step 6: Availability**

Create `src/app/panel/actions.ts`:

```ts
'use server'

import { invalidateAvailability } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { canBeAvailable, driverForAction } from '@/lib/auth/driver'
import { computeAvailableUntil } from '@/lib/domain/availability'
import { readAvailabilityForm } from '@/lib/validation/availability'

/** "Estoy disponible" for 1 h, 2 h, 4 h or until the shift change, or "Ya no estoy disponible" (spec 8.2). */
export async function updateAvailability(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  if (!canBeAvailable(context)) {
    return failure('forbidden', 'Vas a poder marcarte disponible cuando tu perfil esté publicado.')
  }

  const parsed = readAvailabilityForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { supabase, driverId, town } = context
  const { error } =
    parsed.data === 'off'
      ? await supabase.from('availabilities').delete().eq('driver_id', driverId)
      : await supabase.from('availabilities').upsert(
          {
            driver_id: driverId,
            town_id: town.id,
            available_until: computeAvailableUntil(parsed.data, new Date(), town.config).toISOString(),
          },
          { onConflict: 'driver_id' },
        )
  if (error) return failureFromPostgres(error)

  invalidateAvailability(town.id)
  return success(undefined)
}
```

Create `src/app/panel/availability-control.tsx`:

```tsx
'use client'

import { useActionState, useEffect, useOptimistic, useState } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import type { ActionResult } from '@/lib/actions/result'
import { computeAvailableUntil, isAvailabilityOption, type AvailabilityOption } from '@/lib/domain/availability'
import { shortTime } from '@/lib/domain/format'
import type { ShiftConfig } from '@/lib/domain/shifts'
import { updateAvailability } from './actions'

const OPTIONS: readonly { value: AvailabilityOption; label: string }[] = [
  { value: '1h', label: '1 hora' },
  { value: '2h', label: '2 horas' },
  { value: '4h', label: '4 horas' },
  { value: 'until-shift-change', label: 'Hasta el cambio de turno' },
]

const MAX_TIMEOUT_MS = 2_147_483_647
const BUTTON = 'flex h-11 items-center justify-center rounded-lg px-4 font-medium disabled:opacity-60'

/**
 * The server sends `availableUntil` (only if it is still in the future). The tap shows the new state at once
 * (useOptimistic) and rolls back on its own if the action fails. A timer marks the end without reading the
 * time during render.
 */
export function AvailabilityControl({ availableUntil, config }: { availableUntil: string | null; config: ShiftConfig }) {
  const [optimisticUntil, setOptimisticUntil] = useOptimistic(availableUntil)
  const [result, formAction, pending] = useActionState(async (previous: ActionResult | null, form: FormData) => {
    const option = form.get('option')
    if (option === 'off') setOptimisticUntil(null)
    else if (isAvailabilityOption(option)) setOptimisticUntil(computeAvailableUntil(option, new Date(), config).toISOString())
    return updateAvailability(previous, form)
  }, null)

  const [expired, setExpired] = useState<string | null>(null)
  useEffect(() => {
    if (!optimisticUntil) return
    const wait = Math.max(0, Date.parse(optimisticUntil) - Date.now())
    const timer = setTimeout(() => setExpired(optimisticUntil), Math.min(wait, MAX_TIMEOUT_MS))
    return () => clearTimeout(timer)
  }, [optimisticUntil])
  const until = optimisticUntil !== null && optimisticUntil !== expired ? optimisticUntil : null

  return (
    <section aria-labelledby="availability-title" className="flex flex-col gap-4">
      <h2 id="availability-title" className="text-lg font-semibold">
        Disponibilidad
      </h2>
      <p role="status" className="text-xl font-semibold">
        {until ? `Estás disponible hasta las ${shortTime(new Date(until), config.timeZone)}` : 'No estás disponible'}
      </p>
      <form action={formAction} className="flex flex-col gap-4">
        <fieldset disabled={pending} className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">Estoy disponible</legend>
          {OPTIONS.map(({ value, label }) => (
            <button key={value} type="submit" name="option" value={value} className={`${BUTTON} bg-accent text-white`}>
              {label}
            </button>
          ))}
        </fieldset>
        {until ? (
          <button type="submit" name="option" value="off" disabled={pending} className={`${BUTTON} border border-accent text-accent`}>
            Ya no estoy disponible
          </button>
        ) : null}
      </form>
      <ResultNotice result={result} />
    </section>
  )
}
```

How it behaves:
- The optimistic value is set inside the `useActionState` action, so it lasts until the server answers. `updateAvailability` calls `updateTag`, so the same response re-renders the page with the new `availableUntil`; if the action fails, the optimistic value goes back to the server's on its own and `<ResultNotice>` shows the message.
- `new Date()` runs inside the action (an event), never during render.

Create `src/app/panel/page.tsx`:

```tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Skeleton } from '@/components/skeleton'
import { canBeAvailable, requireDriver } from '@/lib/auth/driver'
import { getOwnAvailability } from '@/lib/data/panel'
import { isAvailable } from '@/lib/domain/availability'
import { serverNow } from '@/lib/time'
import { AvailabilityControl } from './availability-control'

export const metadata: Metadata = { title: 'Estado' }

export default function PanelHome() {
  return (
    <div className="flex flex-col gap-6 py-4">
      <h1 className="text-2xl font-semibold">Mi estado</h1>
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Status />
      </Suspense>
    </div>
  )
}

async function Status() {
  const { driver } = await requireDriver('/panel')
  if (!canBeAvailable(driver)) {
    return (
      <EmptyState title="Todavía no podés marcarte disponible">
        Vas a poder cuando tu perfil esté publicado en el sitio.
      </EmptyState>
    )
  }

  const [availableUntil, now] = await Promise.all([getOwnAvailability(driver.id), serverNow()])
  return (
    <>
      <AvailabilityControl
        availableUntil={availableUntil && isAvailable(availableUntil, now) ? availableUntil : null}
        config={driver.town.config}
      />
      <Link href={`/${driver.town.slug}`} className="text-sm underline">
        Ver el inicio del sitio
      </Link>
    </>
  )
}
```

- [ ] **Step 7: E2E (they run in CI after the push)**

Create `e2e/driver-dashboard.spec.ts`:

```ts
import { expect, test } from '@playwright/test'
import { signIn } from './support/session'

// Ana Pérez (ana@test.local, seed) uses her dashboard and the changes show on the public site.
// Serial: the steps share Ana's data. Each run uses unique values, so a retry does not clash.
test.describe.configure({ mode: 'serial' })

test.beforeEach(async ({ page }) => {
  await signIn(page, 'ana')
})

const STATUS = /^(Estás disponible hasta las \d{2}:\d{2}|No estás disponible)$/

test('the availability marked in the dashboard shows on the public site', async ({ page }) => {
  await page.goto('/panel')
  const status = page.getByText(STATUS)
  await expect(status).toBeVisible()

  if ((await status.textContent())?.startsWith('Estás')) {
    await page.getByRole('button', { name: 'Ya no estoy disponible' }).click()
  }
  await expect(status).toHaveText('No estás disponible')

  await page.goto('/totoras')
  const available = page.getByRole('region', { name: 'Disponibles ahora' })
  await expect(available).toHaveAttribute('data-connection', 'connected', { timeout: 15_000 })
  await expect(available.getByText('Ana Pérez')).toHaveCount(0)

  await page.goto('/panel')
  await page.getByRole('group', { name: 'Estoy disponible' }).getByRole('button', { name: '2 horas' }).click()
  await expect(status).toHaveText(/^Estás disponible hasta las \d{2}:\d{2}$/)

  // She stays available: the seed state, which other tests may rely on.
  await page.goto('/totoras')
  await expect(available.getByRole('link', { name: 'Ana Pérez', exact: true })).toBeVisible({ timeout: 15_000 })
})
```

Append to `e2e/auth.spec.ts`:

```ts
test('the dashboard asks to sign in and remembers where to go back', async ({ page }) => {
  await page.goto('/panel')
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fpanel$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeVisible()
})

test('signing out goes back to the public site', async ({ page }) => {
  await signIn(page, 'ana')
  await page.goto('/panel')
  await page.getByRole('button', { name: 'Salir' }).click()
  await expect(page).toHaveURL(/\/totoras$/)
  await page.goto('/panel')
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fpanel$/)
})
```

In `e2e/realtime.spec.ts`, the second test checks Ana, whom the dashboard spec now switches off and on. Replace its first four lines (from `test('the available drivers from the seed…` to the `Ana Pérez` expectation) with:

```ts
test('the available drivers from the seed show up with their time', async ({ page }) => {
  await page.goto('/totoras')
  const available = page.getByRole('region', { name: 'Disponibles ahora' })
  // Elena, not Ana: e2e/driver-dashboard.spec.ts turns Ana's availability off and on again.
  await expect(available.getByRole('link', { name: 'Elena Sosa', exact: true })).toBeVisible()
```

- [ ] **Step 8: Verify locally**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
pnpm start --port 3100 &
until curl -s -o /dev/null http://localhost:3100/totoras; do sleep 1; done
curl -s http://localhost:3100/panel | grep -o 'ingresar?volver=%2Fpanel' | head -1
curl -s http://localhost:3100/panel | grep -o 'Mi estado' | head -1
pkill -f 'next start --port 3100'
```

Expected:
- `Tests  308 passed (308)`; no lint or type errors; the build lists `◐ /panel`.
- Without a session the page streams a redirect to `/ingresar?volver=%2Fpanel` (it is inside `<Suspense>`, so it travels as a client redirect in the RSC payload) and the static shell already has the heading "Mi estado".

With the Google provider configured (task 6), sign in with a test account that has no driver: `/panel` sends it to `/registro`. To try the active dashboard by hand before the admin exists, use task 10's invitation (the fixture script prints a token).

- [ ] **Step 9: Commit**

```bash
git add src/lib src/components/forms/result-notice.tsx src/app/panel e2e
git commit -m "feat(panel): add the driver dashboard with availability

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

### Task 9: Self-registration

`/registro` (spec 9.4 B): a signed-in user without a driver profile fills in their data and consents; the profile stays `pending` and hidden, and the dashboard shows "Tu perfil está en revisión". The form pieces are shared with the profile (task 11) and the admin (plan 4).

**Files:**
- Create: `src/components/forms/field.tsx`, `src/components/forms/use-form-action.ts`, `src/components/forms/driver-fields.tsx`
- Create: `src/lib/actions/drivers.ts`
- Create: `src/app/registro/page.tsx`, `src/app/registro/actions.ts`, `src/app/registro/signup-form.tsx`
- Create: `scripts/lib/fixtures.mjs`, `scripts/lib/fixtures.test.mjs`, `scripts/e2e-fixtures.mjs`, `e2e/support/fixtures.ts`, `e2e/onboarding.spec.ts`

**Interfaces:**
- Consumes: `readDriverForm`, `DRIVER_FORM_FIELDS`, `DriverData`, `formChecked` (task 3), `slugify`, `slugCandidates`, `userFromClient`, `requireUser`, `getOwnDriver` (tasks 4 and 8), `ERROR_MESSAGES`, `failure`, `failureFromPostgres`, `fieldErrors` (task 2), `getTown`, `listServices`, `DEFAULT_TOWN`, `connectDev`.
- Produces:
  - `@/components/forms/field` (`'use client'`): `Field(props: ComponentProps<'input'> & { label: string; name: string; error?: string; hint?: string })` (renders the label and the `<input>` with its own `useId()`, forwards every other prop to the input, links hint and error with `aria-describedby`, `className` replaces the default classes; contract 5, as agreed with plan 4) and `TextAreaField` (the same for a `<textarea>`).
  - `@/components/forms/use-form-action`: `useFormAction(action): { result, version, onSubmit, pending }`.
  - `@/components/forms/driver-fields`: `type DriverFieldValues`, `EMPTY_DRIVER_FIELDS`, `<DriverFields services values errors? />` (named after `DRIVER_FORM_FIELDS`).
  - `@/lib/actions/drivers` (`server-only`): `insertDriverWithUniqueSlug(supabase, row: Omit<DriverInsert, 'slug'>): Promise<{ id; slug } | { error }>`, `syncDriverServices(supabase, driverId, slugs): Promise<DatabaseError | null>`, `driverColumns(data: DriverData)`.
  - `registerDriver(previous, form): Promise<ActionResult>` (`src/app/registro/actions.ts`).
  - `scripts/e2e-fixtures.mjs reset-user <user@test.local> | invite <slug>`; `scripts/lib/fixtures.mjs`: `parseFixtureArgs(args)`.
  - `e2e/support/fixtures.ts`: `resetTestUser(email)`, `createInvitation(slug): string`.

- [ ] **Step 1: Write the failing test of the fixtures arguments**

Create `scripts/lib/fixtures.test.mjs`:

```js
import { describe, expect, it } from 'vitest'
import { parseFixtureArgs } from './fixtures.mjs'

describe('parseFixtureArgs', () => {
  it('reads the two commands', () => {
    expect(parseFixtureArgs(['reset-user', 'new@test.local'])).toEqual({ name: 'reset-user', email: 'new@test.local' })
    expect(parseFixtureArgs(['invite', 'julian-rios'])).toEqual({ name: 'invite', slug: 'julian-rios' })
  })

  it.each([
    [['reset-user', 'someone@gmail.com']],
    [['reset-user']],
    [['invite', "x'; drop table drivers"]],
    [['delete', 'julian-rios']],
    [[]],
  ])('rejects %j', (args) => {
    expect(() => parseFixtureArgs(args)).toThrow('Usage')
  })
})
```

```bash
pnpm test scripts/lib/fixtures.test.mjs
```

Expected: FAIL, `Failed to resolve import "./fixtures.mjs"`.

- [ ] **Step 2: The E2E fixtures script**

Create `scripts/lib/fixtures.mjs`:

```js
const TEST_EMAIL = /^[a-z0-9.+-]+@test\.local$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

/**
 * Arguments of scripts/e2e-fixtures.mjs. Only E2E test users (@test.local) and valid slugs:
 * the script never touches a real account.
 * @param {string[]} args
 * @returns {{ name: 'reset-user', email: string } | { name: 'invite', slug: string }}
 */
export function parseFixtureArgs(args) {
  const [name, value = ''] = args
  if (name === 'reset-user' && TEST_EMAIL.test(value)) return { name, email: value }
  if (name === 'invite' && SLUG.test(value)) return { name, slug: value }
  throw new Error('Usage: e2e-fixtures.mjs reset-user <user@test.local> | invite <slug>')
}
```

Create `scripts/e2e-fixtures.mjs`:

```js
// ONLY for the E2E tests: prepares the onboarding fixtures in the DEVELOPMENT database.
// Usage (from e2e/support/fixtures.ts):
//   node --env-file-if-exists=.env.db scripts/e2e-fixtures.mjs reset-user <user@test.local>
//     Undoes what a previous run left for that test user: a self-registered driver is deleted,
//     a claimed one goes back to unclaimed and hidden, and the claim attempts are cleared.
//   node --env-file-if-exists=.env.db scripts/e2e-fixtures.mjs invite <slug>
//     Leaves that driver unclaimed and prints a new invitation token, created by
//     create_invitation() as admin@test.local (the same path the admin panel of plan 4 uses).
import { connectDev } from './lib/connection.mjs'
import { parseFixtureArgs } from './lib/fixtures.mjs'

let command
try {
  command = parseFixtureArgs(process.argv.slice(2))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}

const UNCLAIM = 'update public.drivers set user_id = null, visible = false, consented_at = null'

async function userId(client, email) {
  const { rows } = await client.query('select id from auth.users where email = $1', [email])
  if (!rows[0]) throw new Error(`Test user ${email} does not exist: run pnpm db:seed with E2E_PASSWORD`)
  return rows[0].id
}

async function resetUser(client, email) {
  const id = await userId(client, email)
  await client.query(`delete from public.drivers where user_id = $1 and source = 'signup'`, [id])
  await client.query(`${UNCLAIM} where user_id = $1 and source = 'admin'`, [id])
  await client.query('delete from public.claim_attempts where user_id = $1', [id])
}

async function invite(client, slug) {
  const { rows } = await client.query('select id from public.drivers where slug = $1', [slug])
  if (!rows[0]) throw new Error(`Driver ${slug} does not exist`)
  const driverId = rows[0].id
  await client.query(`${UNCLAIM} where id = $1`, [driverId])

  // create_invitation() is SECURITY INVOKER and checks is_admin(): it runs with the admin's claims.
  const adminId = await userId(client, 'admin@test.local')
  await client.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: adminId, role: 'authenticated' })])
  await client.query('set local role authenticated')
  const { rows: created } = await client.query('select public.create_invitation($1) as token', [driverId])
  await client.query('reset role')
  return created[0].token
}

const client = await connectDev()
try {
  await client.query('begin')
  if (command.name === 'reset-user') await resetUser(client, command.email)
  else process.stdout.write(`${await invite(client, command.slug)}\n`)
  await client.query('commit')
} catch (error) {
  await client.query('rollback').catch(() => {})
  console.error(`Could not prepare the fixture: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
} finally {
  await client.end()
}
```

Create `e2e/support/fixtures.ts`:

```ts
import { execFileSync } from 'node:child_process'

// Writes to the development database through scripts/e2e-fixtures.mjs (the publishable key cannot).
function fixture(...args: string[]): string {
  return execFileSync('node', ['--env-file-if-exists=.env.db', 'scripts/e2e-fixtures.mjs', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim()
}

/** Leaves the test user without a driver profile, as after the seed. */
export function resetTestUser(email: `${string}@test.local`): void {
  fixture('reset-user', email)
}

/** A fresh invitation token for that driver, who is left unclaimed and hidden. */
export function createInvitation(slug: string): string {
  return fixture('invite', slug)
}
```

```bash
pnpm test
node --env-file-if-exists=.env.db scripts/e2e-fixtures.mjs reset-user new@test.local && echo reset-ok
node --env-file-if-exists=.env.db scripts/e2e-fixtures.mjs reset-user someone@gmail.com; echo "exit $?"
```

Expected: `Tests  314 passed (314)`; `reset-ok`; then the usage message and `exit 1` (only `@test.local` users).

- [ ] **Step 3: Form building blocks**

Create `src/components/forms/field.tsx`:

```tsx
'use client'

import { useId, type ComponentProps } from 'react'

type FieldProps = { label: string; name: string; error?: string; hint?: string }

const CONTROL_CLASS =
  'min-h-11 w-full rounded-lg border border-black/15 bg-background px-3 py-2 aria-[invalid=true]:border-red-700'

function describedBy(id: string, hint: string | undefined, error: string | undefined, extra: string | undefined) {
  return [extra, hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined
}

function Frame({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm opacity-80">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Label, input, hint and error, linked for screen readers (aria-describedby, aria-invalid).
 * Every other prop goes to the <input>; a passed className replaces the default one.
 */
export function Field({
  label,
  error,
  hint,
  id,
  className,
  'aria-describedby': extra,
  ...input
}: ComponentProps<'input'> & FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <Frame id={fieldId} label={label} hint={hint} error={error}>
      <input
        {...input}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error, extra)}
        className={className ?? CONTROL_CLASS}
      />
    </Frame>
  )
}

/** The same as Field, for a <textarea> (driver bio, ride notes). */
export function TextAreaField({
  label,
  error,
  hint,
  id,
  className,
  'aria-describedby': extra,
  ...textarea
}: ComponentProps<'textarea'> & FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <Frame id={fieldId} label={label} hint={hint} error={error}>
      <textarea
        {...textarea}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error, extra)}
        className={className ?? CONTROL_CLASS}
      />
    </Frame>
  )
}
```

Create `src/components/forms/use-form-action.ts`:

```ts
'use client'

import { startTransition, useActionState, type FormEvent } from 'react'
import type { ActionResult } from '@/lib/actions/result'

type FormAction<T> = (previous: ActionResult<T> | null, form: FormData) => Promise<ActionResult<T>>
type State<T> = { result: ActionResult<T> | null; version: number }

/**
 * useActionState for long forms. React resets a `<form action>` after every submission, even when the
 * action returns a validation error, and the driver would lose what they typed. Here the form submits
 * from onSubmit (no automatic reset) and `version` grows only on success: use it as the form `key`
 * to start over with the fresh server values.
 */
export function useFormAction<T>(action: FormAction<T>) {
  const [state, dispatch, pending] = useActionState(
    async (previous: State<T>, form: FormData): Promise<State<T>> => {
      const result = await action(previous.result, form)
      return { result, version: result.ok ? previous.version + 1 : previous.version }
    },
    { result: null, version: 0 },
  )

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const form = new FormData(event.currentTarget, submitter)
    startTransition(() => dispatch(form))
  }

  return { result: state.result, version: state.version, onSubmit, pending }
}
```

Create `src/components/forms/driver-fields.tsx`:

```tsx
import type { Service } from '@/lib/data/types'
import { DRIVER_FORM_FIELDS as F } from '@/lib/validation/driver'
import { Field, TextAreaField } from './field'

export type DriverFieldValues = {
  name: string
  phone: string
  phoneIsMobile: boolean
  whatsapp: string
  bio: string
  vehicleMake: string
  vehicleModel: string
  vehicleColor: string
  vehicleSeats: string
  services: string[]
}

export const EMPTY_DRIVER_FIELDS: DriverFieldValues = {
  name: '',
  phone: '',
  phoneIsMobile: true,
  whatsapp: '',
  bio: '',
  vehicleMake: '',
  vehicleModel: '',
  vehicleColor: '',
  vehicleSeats: '',
  services: [],
}

/**
 * The driver's data fields, named after DRIVER_FORM_FIELDS (what readDriverForm reads).
 * Used by /registro and /panel/perfil; plan 4 builds its "add driver" form with the same names.
 */
export function DriverFields({
  services,
  values,
  errors = {},
}: {
  services: Service[]
  values: DriverFieldValues
  errors?: Record<string, string>
}) {
  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Nombre y apellido"
        name={F.name}
        defaultValue={values.name}
        autoComplete="name"
        required
        maxLength={80}
        error={errors[F.name]}
      />
      <Field
        label="Teléfono"
        name={F.phone}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        defaultValue={values.phone}
        required
        hint="Con la característica, por ejemplo 3476 15 123456."
        error={errors[F.phone]}
      />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name={F.phoneIsMobile} defaultChecked={values.phoneIsMobile} className="size-5" />
        ¿Es celular?
      </label>
      <Field
        label="WhatsApp (opcional)"
        name={F.whatsapp}
        type="tel"
        inputMode="tel"
        defaultValue={values.whatsapp}
        hint="Solo si es otro número. Si lo dejás vacío, usamos el teléfono."
        error={errors[F.whatsapp]}
      />
      <TextAreaField
        label="Presentación (opcional)"
        name={F.bio}
        defaultValue={values.bio}
        maxLength={500}
        rows={3}
        hint="Hasta 500 caracteres."
        error={errors[F.bio]}
      />

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-semibold">Vehículo</legend>
        <Field label="Marca" name={F.vehicleMake} defaultValue={values.vehicleMake} maxLength={40} error={errors[F.vehicleMake]} />
        <Field label="Modelo" name={F.vehicleModel} defaultValue={values.vehicleModel} maxLength={40} error={errors[F.vehicleModel]} />
        <Field label="Color" name={F.vehicleColor} defaultValue={values.vehicleColor} maxLength={30} error={errors[F.vehicleColor]} />
        <Field
          label="Lugares para pasajeros"
          name={F.vehicleSeats}
          type="number"
          inputMode="numeric"
          min={1}
          max={20}
          defaultValue={values.vehicleSeats}
          error={errors[F.vehicleSeats]}
        />
      </fieldset>

      <fieldset aria-describedby={errors[F.services] ? 'services-error' : undefined}>
        <legend className="mb-2 font-semibold">Servicios</legend>
        <ul className="flex flex-col">
          {services.map((service) => (
            <li key={service.slug}>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  name={F.services}
                  value={service.slug}
                  defaultChecked={values.services.includes(service.slug)}
                  className="size-5"
                />
                {service.name}
              </label>
            </li>
          ))}
        </ul>
        {errors[F.services] ? (
          <p id="services-error" className="text-sm font-medium text-red-700">
            {errors[F.services]}
          </p>
        ) : null}
      </fieldset>
    </div>
  )
}
```

- [ ] **Step 4: Driver writes shared with the admin**

Create `src/lib/actions/drivers.ts`:

```ts
import 'server-only'
import { slugCandidates, slugify } from '@/lib/domain/slug'
import type { ServerSupabaseClient } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/database.types'
import type { DriverData } from '@/lib/validation/driver'

type DriverInsert = Database['public']['Tables']['drivers']['Insert']
type DatabaseError = { code?: string; message: string }

const SLUG_ATTEMPTS = 5

function isSlugConflict(error: DatabaseError): boolean {
  return error.code === '23505' && error.message.includes('drivers_slug_unique')
}

/**
 * Inserts a driver with a slug generated on the server from the name (slugify + uniqueSlug, never typed
 * by the user). A driver only sees the slugs of visible drivers, so on a slug conflict it tries the next
 * candidate. Plan 4 (admin) reuses it.
 */
export async function insertDriverWithUniqueSlug(
  supabase: ServerSupabaseClient,
  row: Omit<DriverInsert, 'slug'>,
): Promise<{ id: string; slug: string } | { error: DatabaseError }> {
  const base = slugify(row.name)
  const { data: existing, error: readError } = await supabase
    .from('drivers')
    .select('slug')
    .eq('town_id', row.town_id)
    .like('slug', `${base}%`)
  if (readError) return { error: readError }

  let lastError: DatabaseError = { message: 'No slug candidates' }
  for (const slug of slugCandidates(base, new Set(existing.map((driver) => driver.slug)), SLUG_ATTEMPTS)) {
    const { data, error } = await supabase.from('drivers').insert({ ...row, slug }).select('id, slug').single()
    if (!error) return data
    if (!isSlugConflict(error)) return { error }
    lastError = error
  }
  return { error: lastError }
}

/** Leaves exactly these catalog services on the driver. Unknown slugs are ignored. */
export async function syncDriverServices(
  supabase: ServerSupabaseClient,
  driverId: string,
  slugs: readonly string[],
): Promise<DatabaseError | null> {
  const { data: services, error } = await supabase.from('services').select('id, slug').in('slug', [...slugs])
  if (error) return error
  const wanted = services.map((service) => service.id)

  let remove = supabase.from('driver_services').delete().eq('driver_id', driverId)
  if (wanted.length > 0) remove = remove.not('service_id', 'in', `(${wanted.join(',')})`)
  const removed = await remove
  if (removed.error) return removed.error

  if (wanted.length === 0) return null
  const added = await supabase
    .from('driver_services')
    .upsert(
      wanted.map((serviceId) => ({ driver_id: driverId, service_id: serviceId })),
      { onConflict: 'driver_id,service_id', ignoreDuplicates: true },
    )
  return added.error
}

/** DriverData → columns of drivers that the driver may edit (the trigger protects the rest). */
export function driverColumns(data: DriverData) {
  return {
    name: data.name,
    phone: data.phone,
    whatsapp: data.whatsapp,
    bio: data.bio,
    vehicle_make: data.vehicleMake,
    vehicle_model: data.vehicleModel,
    vehicle_color: data.vehicleColor,
    vehicle_seats: data.vehicleSeats,
  } satisfies Partial<DriverInsert>
}
```

- [ ] **Step 5: The registration**

Create `src/app/registro/actions.ts`:

```ts
'use server'

import { redirect } from 'next/navigation'
import { driverColumns, insertDriverWithUniqueSlug, syncDriverServices } from '@/lib/actions/drivers'
import { ERROR_MESSAGES, failure, failureFromPostgres, fieldErrors, type ActionResult } from '@/lib/actions/result'
import { userFromClient } from '@/lib/auth/session'
import { DEFAULT_TOWN } from '@/lib/config/app'
import { getTown } from '@/lib/data/towns'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readDriverForm } from '@/lib/validation/driver'
import { formChecked } from '@/lib/validation/form-data'

const CONSENT_MESSAGE = 'Para registrarte tenés que aceptar que se publiquen tus datos.'

/**
 * Self-registration (spec 9.4 B). The protect_driver_columns trigger forces status = pending,
 * visible = false, source = signup, user_id = auth.uid() and consented_at = now().
 * Nothing public changes (the driver is hidden), so no cache is invalidated.
 */
export async function registerDriver(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', ERROR_MESSAGES.unauthenticated)

  const parsed = readDriverForm(form)
  const consent = formChecked(form, 'consent')
  if (!parsed.success || !consent) {
    const fields = parsed.success ? {} : fieldErrors(parsed.error)
    if (!consent) fields.consent = CONSENT_MESSAGE
    return failure('invalid', ERROR_MESSAGES.invalid, fields)
  }

  // A single town for now (spec 6): registration happens there.
  const town = await getTown(DEFAULT_TOWN)
  if (!town) return failure('internal', ERROR_MESSAGES.internal)

  const existing = await supabase.from('drivers').select('id').eq('user_id', user.id).maybeSingle()
  if (existing.error) return failureFromPostgres(existing.error)
  if (existing.data) redirect('/panel')

  const inserted = await insertDriverWithUniqueSlug(supabase, {
    ...driverColumns(parsed.data),
    town_id: town.id,
    user_id: user.id,
  })
  if ('error' in inserted) {
    // Registered from two tabs at once: the profile already exists.
    if (inserted.error.code === '23505' && inserted.error.message.includes('drivers_user_id_key')) redirect('/panel')
    return failureFromPostgres(inserted.error)
  }

  const servicesError = await syncDriverServices(supabase, inserted.id, parsed.data.services)
  // The profile exists already; the driver can pick the services again in /panel/perfil.
  if (servicesError) console.error(`[registro] driver ${inserted.id} saved without services: ${servicesError.message}`)

  redirect('/panel')
}
```

Create `src/app/registro/signup-form.tsx`:

```tsx
'use client'

import { DriverFields, EMPTY_DRIVER_FIELDS } from '@/components/forms/driver-fields'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import type { Service } from '@/lib/data/types'
import { registerDriver } from './actions'

export function SignupForm({ services }: { services: Service[] }) {
  const { result, onSubmit, pending } = useFormAction(registerDriver)
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  return (
    <form onSubmit={onSubmit} method="post" className="flex flex-col gap-6">
      <DriverFields services={services} values={EMPTY_DRIVER_FIELDS} errors={errors} />
      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="consent"
            className="mt-1 size-5"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? 'consent-error' : undefined}
          />
          <span>Acepto que mi nombre, foto, teléfono, vehículo y servicios se publiquen en el sitio cuando aprueben mi perfil.</span>
        </label>
        {errors.consent ? (
          <p id="consent-error" className="text-sm font-medium text-red-700">
            {errors.consent}
          </p>
        ) : null}
      </div>
      <ResultNotice result={result} />
      <SubmitButton pending={pending} pendingLabel="Enviando…">
        Enviar mi registro
      </SubmitButton>
    </form>
  )
}
```

Create `src/app/registro/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { Skeleton } from '@/components/skeleton'
import { getOwnDriver } from '@/lib/auth/driver'
import { requireUser } from '@/lib/auth/session'
import { listServices } from '@/lib/data/services'
import { SignupForm } from './signup-form'

export const metadata: Metadata = { title: 'Registrarme como conductor', robots: { index: false, follow: false } }

export default function SignupPage() {
  return (
    <AuthPage title="Registrate como conductor">
      <p>Completá tus datos. La administración revisa cada perfil antes de publicarlo en el sitio.</p>
      <Suspense fallback={<Skeleton className="h-[48rem]" />}>
        <Signup />
      </Suspense>
    </AuthPage>
  )
}

async function Signup() {
  const user = await requireUser('/registro')
  if (await getOwnDriver(user.id)) redirect('/panel')
  const services = await listServices()
  return <SignupForm services={services} />
}
```

- [ ] **Step 6: E2E (they run in CI after the push)**

Create `e2e/onboarding.spec.ts`:

```ts
import { expect, test } from '@playwright/test'
import { resetTestUser } from './support/fixtures'
import { signIn } from './support/session'

// new@test.local (seed, no driver) goes through both ways in (spec 9.4 A and B).
// Serial: both steps use the same user, and each one starts by resetting it.
test.describe.configure({ mode: 'serial' })

test('a new user registers as a driver and stays pending', async ({ page }) => {
  resetTestUser('new@test.local')
  await signIn(page, 'new')
  await page.goto('/ingresar')
  await expect(page).toHaveURL(/\/registro$/)

  await page.getByLabel('Nombre y apellido', { exact: true }).fill('Nora Núñez')
  await page.getByLabel('Teléfono', { exact: true }).fill('3476 15 656875')
  await page.getByRole('checkbox', { name: 'Dentro del pueblo' }).check()
  await page.getByRole('button', { name: 'Enviar mi registro' }).click()
  await expect(page.getByText('Para registrarte tenés que aceptar que se publiquen tus datos.')).toBeVisible()
  // The form kept what was typed.
  await expect(page.getByLabel('Nombre y apellido', { exact: true })).toHaveValue('Nora Núñez')

  await page.getByRole('checkbox', { name: /^Acepto que mi nombre/ }).check()
  await page.getByRole('button', { name: 'Enviar mi registro' }).click()
  await expect(page).toHaveURL(/\/panel$/)
  await expect(page.getByText('Tu perfil está en revisión')).toBeVisible()
  await expect(page.getByText('Todavía no podés marcarte disponible')).toBeVisible()

  await page.goto('/totoras/conductores')
  await expect(page.getByText('Nora Núñez')).toHaveCount(0)
})
```

- [ ] **Step 7: Verify locally**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
pnpm start --port 3100 &
until curl -s -o /dev/null http://localhost:3100/totoras; do sleep 1; done
curl -s http://localhost:3100/registro | grep -o 'ingresar?volver=%2Fregistro' | head -1
pkill -f 'next start --port 3100'
```

Expected: `Tests  314 passed (314)`; no lint or type errors; the build lists `◐ /registro`; without a session `/registro` redirects to `/ingresar?volver=%2Fregistro`.

By hand (with task 6 done): sign in with a Google test account, fill `/registro` without the consent (the error shows under the checkbox and the values stay), then with it: the browser lands on `/panel` with "Tu perfil está en revisión" and the directory `/totoras/conductores` does not list the new driver.

- [ ] **Step 8: Commit**

```bash
git add src/components/forms src/lib/actions/drivers.ts src/app/registro scripts e2e
git commit -m "feat(registro): let drivers sign up and wait for approval

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

### Task 10: Claim an invitation

> **Update (2026-11-29):** no `GoogleSignIn`: the signed-out page links to "Ingresar" (`signInPath('/reclamar/<token>')`) and "Crear cuenta" (see the update before task 5, "What later tasks change").
>
> **As built (2026-11-29), differences from the steps below:**
> - "Crear cuenta" goes to `signUpPath('/reclamar/<token>')` (`/crear-cuenta?volver=…`), and the return path survives sign-up (resolved open question in the update before task 5). Signed-out copy: "Ingresá con tu cuenta, o creá una, para tomar tu perfil…" plus "Si creás la cuenta ahora, el enlace del mail de confirmación te trae de vuelta a esta invitación."
> - **The admin never uses the driver pages:** `requireDriver` sends an admin to `ADMIN_HOME_PATH` (`/admin/conductores`) before looking for a driver profile, and `/registro` uses the new `requireUnregisteredUser` (no session → `/ingresar?volver=/registro`, admin → `/admin/conductores`, already a driver → `/panel`). `registerDriver` and `claimInvitation` refuse an admin session too (a direct POST), and a signed-in admin who opens an invitation sees the preview with "Entraste con la cuenta de administración" instead of the form.
> - The page calls `currentUser()` (which awaits `connection()`) before the preview RPC, because supabase-js reads the clock. `src/app/reclamar/[token]/error.tsx` catches a failed preview.
> - E2E: the claim test stays in `e2e/onboarding.spec.ts` (serial with registration: same user, and a new invitation invalidates the previous one) and signs in through the "Ingresar" link and the `/ingresar` form. `e2e/claim.spec.ts` covers bad links and the return path between `/ingresar` and `/crear-cuenta`; `e2e/panel-access.spec.ts` the admin redirects.
> - Unit tests also cover `signUpPath`, `requireDriver` / `requireUnregisteredUser`, `signUpWithEmail` (`emailRedirectTo`), `claimInvitation` and the admin refusal of `registerDriver`.

`/reclamar/[token]` (spec 9.3 and 9.4 A): the preview "¿Sos {nombre}?", sign-in, consent, and the claim. `claim_invitation()` records every attempt and blocks after 10 failures in an hour.

**Files:**
- Create: `src/lib/validation/claim.ts`, `src/lib/validation/claim.test.ts`
- Create: `src/app/reclamar/[token]/page.tsx`, `src/app/reclamar/[token]/actions.ts`, `src/app/reclamar/[token]/claim-form.tsx`
- Modify: `e2e/onboarding.spec.ts`

**Interfaces:**
- Consumes: `preview_invitation(p_token)` and `claim_invitation(p_token)` (RPC), `createServerSupabaseClient`, `userFromClient`, `currentUser`, `getOwnDriver`, `invalidateVisibility`, `failureFromZod`, `AuthPage`, `GoogleSignIn`, `DriverAvatar`, `EmptyState`, `SubmitButton`, `ResultNotice`, `createInvitation` (task 9).
- Produces:
  - `@/lib/validation/claim`: `isInvitationToken(value): value is string` (43 base64url characters), `readClaimForm(form)` (`token`, `consent`).
  - `claimInvitation(previous, form): Promise<ActionResult>` (`src/app/reclamar/[token]/actions.ts`).

- [ ] **Step 1: Write the failing test**

Create `src/lib/validation/claim.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { isInvitationToken, readClaimForm } from './claim'

const TOKEN = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJ0123-_6'

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.append(name, value)
  return data
}

describe('isInvitationToken', () => {
  it('has 43 base64url characters', () => {
    expect(TOKEN).toHaveLength(43)
    expect(isInvitationToken(TOKEN)).toBe(true)
    expect(isInvitationToken(`${TOKEN}=`)).toBe(false)
    expect(isInvitationToken('short')).toBe(false)
    expect(isInvitationToken(undefined)).toBe(false)
  })
})

describe('readClaimForm', () => {
  it('needs the token and the consent', () => {
    expect(readClaimForm(form({ token: TOKEN, consent: 'on' })).data).toEqual({ token: TOKEN, consent: true })
    const result = readClaimForm(form({ token: TOKEN }))
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({ consent: 'Para tomar tu perfil tenés que aceptar que se publiquen tus datos.' })
  })

  it('rejects a cut token', () => {
    expect(readClaimForm(form({ token: TOKEN.slice(0, 20), consent: 'on' })).success).toBe(false)
  })
})
```

```bash
pnpm test src/lib/validation/claim.test.ts
```

Expected: FAIL, `Failed to resolve import "./claim"`.

- [ ] **Step 2: Implement the validation**

Create `src/lib/validation/claim.ts`:

```ts
import { z } from 'zod'
import { formChecked, formText } from './form-data'

/** create_invitation() returns 32 random bytes in base64url without padding: 43 characters. */
const INVITATION_TOKEN = /^[A-Za-z0-9_-]{43}$/

export function isInvitationToken(value: unknown): value is string {
  return typeof value === 'string' && INVITATION_TOKEN.test(value)
}

const claimSchema = z.object({
  token: z.string().regex(INVITATION_TOKEN, 'El enlace de la invitación está incompleto.'),
  consent: z.boolean().refine((value) => value, 'Para tomar tu perfil tenés que aceptar que se publiquen tus datos.'),
})

/** Claim form: the token (hidden field) and the consent checkbox (spec 8.5). */
export function readClaimForm(form: FormData) {
  return claimSchema.safeParse({ token: formText(form, 'token'), consent: formChecked(form, 'consent') })
}
```

- [ ] **Step 3: The claim action and form**

Create `src/app/reclamar/[token]/actions.ts`:

```ts
'use server'

import { redirect } from 'next/navigation'
import { invalidateVisibility } from '@/lib/actions/invalidate'
import { ERROR_MESSAGES, failure, failureFromPostgres, failureFromZod, type ActionResult } from '@/lib/actions/result'
import { userFromClient } from '@/lib/auth/session'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readClaimForm } from '@/lib/validation/claim'

/**
 * Claims the profile created by the admin (spec 9.3). claim_invitation() records every attempt and
 * blocks after 10 failures in an hour (54000); an invalid token returns null instead of raising.
 */
export async function claimInvitation(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', ERROR_MESSAGES.unauthenticated)

  const parsed = readClaimForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { data: driverId, error } = await supabase.rpc('claim_invitation', { p_token: parsed.data.token })
  if (error) {
    if (error.code === '54000') return failure('rate-limited', 'Hiciste demasiados intentos. Probá de nuevo en una hora.')
    return failureFromPostgres(error)
  }
  if (!driverId) {
    return failure('invalid', 'La invitación no es válida, ya se usó o venció. Pedile una nueva a la administración.')
  }

  // The driver is now visible: everything RLS shows by visibility changes in their town.
  const { data: driver, error: readError } = await supabase.from('drivers').select('town_id').eq('id', driverId).single()
  if (readError) console.error(`[reclamar] could not read the claimed driver: ${readError.message}`)
  else invalidateVisibility(driver.town_id, driverId)

  redirect('/panel')
}
```

Create `src/app/reclamar/[token]/claim-form.tsx`:

```tsx
'use client'

import { useActionState } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { claimInvitation } from './actions'

export function ClaimForm({ token }: { token: string }) {
  const [result, formAction] = useActionState(claimInvitation, null)
  const consentError = result && !result.ok ? result.error.fields?.consent : undefined
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="consent"
            className="mt-1 size-5"
            aria-invalid={consentError ? true : undefined}
            aria-describedby={consentError ? 'consent-error' : undefined}
          />
          <span>Acepto que mi nombre, foto, teléfono, vehículo y servicios se publiquen en el sitio.</span>
        </label>
        {consentError ? (
          <p id="consent-error" className="text-sm font-medium text-red-700">
            {consentError}
          </p>
        ) : null}
      </div>
      <ResultNotice result={result} />
      <SubmitButton pendingLabel="Tomando tu perfil…">Sí, soy yo: tomar mi perfil</SubmitButton>
    </form>
  )
}
```

- [ ] **Step 4: The page**

Create `src/app/reclamar/[token]/page.tsx`:

```tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AuthPage } from '@/components/auth-page'
import { DriverAvatar } from '@/components/driver-avatar'
import { EmptyState } from '@/components/empty-state'
import { GoogleSignIn } from '@/components/google-sign-in'
import { Skeleton } from '@/components/skeleton'
import { getOwnDriver } from '@/lib/auth/driver'
import { currentUser } from '@/lib/auth/session'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { isInvitationToken } from '@/lib/validation/claim'
import { ClaimForm } from './claim-form'

export const metadata: Metadata = { title: 'Tomar tu perfil', robots: { index: false, follow: false } }

type Props = PageProps<'/reclamar/[token]'>

export default function ClaimPage({ params }: Props) {
  return (
    <AuthPage>
      <Suspense fallback={<Skeleton className="mt-4 h-64" />}>
        <Claim params={params} />
      </Suspense>
    </AuthPage>
  )
}

function InvalidInvitation() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Esta invitación no sirve</h1>
      <EmptyState title="El enlace no es válido, ya se usó o venció">Pedile una invitación nueva a la administración.</EmptyState>
    </>
  )
}

async function Claim({ params }: Pick<Props, 'params'>) {
  const { token } = await params
  if (!isInvitationToken(token)) return <InvalidInvitation />

  // Not cached: the preview depends on the token, and the token must not end up in a cache key.
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.rpc('preview_invitation', { p_token: token })
  if (error) throw new Error(`Could not preview the invitation: ${error.message}`)
  const invitation = data[0]
  if (!invitation) return <InvalidInvitation />

  const user = await currentUser()
  const ownDriver = user ? await getOwnDriver(user.id) : null

  return (
    <div className="flex flex-col gap-4 py-4">
      <div className="flex items-center gap-4">
        <DriverAvatar name={invitation.name} photoPath={invitation.photo_path ?? null} size="large" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">¿Sos {invitation.name}?</h1>
          <p className="opacity-80">Remisero en {invitation.town}</p>
        </div>
      </div>

      {!user ? (
        <>
          <p>Ingresá con tu cuenta de Google para tomar tu perfil. Después vas a poder marcarte disponible, cargar tus tarifas y publicar viajes.</p>
          <GoogleSignIn returnTo={`/reclamar/${token}`} />
        </>
      ) : ownDriver ? (
        <EmptyState title="Tu cuenta ya tiene un perfil de conductor">
          <Link href="/panel" className="underline">
            Ir a mi panel
          </Link>
        </EmptyState>
      ) : (
        <ClaimForm token={token} />
      )}
    </div>
  )
}
```

The token is not cached anywhere: the preview runs on every request inside `<Suspense>`, and `Referrer-Policy: strict-origin-when-cross-origin` (plan 1) keeps the path out of the referrer sent to other sites.

- [ ] **Step 5: E2E (they run in CI after the push)**

In `e2e/onboarding.spec.ts`, change the fixtures import to `import { createInvitation, resetTestUser } from './support/fixtures'` and append:

```ts
test('an invited driver claims the profile and lands on the dashboard', async ({ page }) => {
  resetTestUser('new@test.local')
  const token = createInvitation('julian-rios')

  await page.goto(`/reclamar/${token}`)
  await expect(page.getByRole('heading', { level: 1, name: '¿Sos Julián Ríos?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ingresar con Google' })).toBeVisible()

  // Google cannot be automated: the test user signs in with a password and opens the link again.
  await signIn(page, 'new')
  await page.reload()
  await page.getByRole('button', { name: 'Sí, soy yo: tomar mi perfil' }).click()
  await expect(page.getByText('Para tomar tu perfil tenés que aceptar que se publiquen tus datos.')).toBeVisible()

  await page.getByRole('checkbox', { name: /^Acepto que mi nombre/ }).check()
  await page.getByRole('button', { name: 'Sí, soy yo: tomar mi perfil' }).click()
  await expect(page).toHaveURL(/\/panel$/)
  await expect(page.getByRole('group', { name: 'Estoy disponible' })).toBeVisible()

  await page.goto('/totoras/conductores')
  await expect(page.getByRole('link', { name: /Julián Ríos/ })).toBeVisible()

  // The link works only once.
  await page.goto(`/reclamar/${token}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Esta invitación no sirve' })).toBeVisible()
})
```

- [ ] **Step 6: Verify locally**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
pnpm start --port 3100 &
until curl -s -o /dev/null http://localhost:3100/totoras; do sleep 1; done
curl -s http://localhost:3100/reclamar/abc | grep -o 'Esta invitación no sirve' | head -1
TOKEN=$(node --env-file-if-exists=.env.db scripts/e2e-fixtures.mjs invite julian-rios)
curl -s "http://localhost:3100/reclamar/$TOKEN" | grep -oE '¿Sos Julián Ríos\?|Ingresar con Google' | sort -u
pkill -f 'next start --port 3100'
```

Expected:
- `Tests  317 passed (317)`; no lint or type errors; the build lists `◐ /reclamar/[token]`.
- `Esta invitación no sirve` (a malformed token never reaches the database).
- `¿Sos Julián Ríos?` and `Ingresar con Google` (valid token, no session).

By hand (with task 6 done): open `http://localhost:3000/reclamar/$TOKEN` in `pnpm dev`, sign in with a Google test account that has no driver, accept and press "Sí, soy yo: tomar mi perfil": the browser lands on `/panel` with the availability buttons, and `/totoras/conductores` lists Julián Ríos. Reopening the link shows "Esta invitación no sirve". Afterwards, `node --env-file-if-exists=.env.db scripts/e2e-fixtures.mjs invite julian-rios` leaves Julián unclaimed again (or `pnpm db:seed`).

- [ ] **Step 7: Commit**

```bash
git add src/lib/validation/claim.ts src/lib/validation/claim.test.ts "src/app/reclamar" e2e/onboarding.spec.ts
git commit -m "feat(reclamar): let invited drivers claim their profile

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

### Task 11: Profile and photo

`/panel/perfil`: data, vehicle, services and photo. The photo is checked by type and size, resized in the browser to ~512 px WebP and uploaded to `driver-photos/{driver_id}/{uuid}.webp` (spec 7 and 12).

**Files:**
- Create: `src/lib/domain/photo.ts`, `src/lib/domain/photo.test.ts`, `src/lib/browser/resize-photo.ts`
- Modify: `next.config.ts`
- Create: `src/app/panel/perfil/page.tsx`, `src/app/panel/perfil/actions.ts`, `src/app/panel/perfil/profile-form.tsx`, `src/app/panel/perfil/photo-uploader.tsx`
- Modify: `e2e/driver-dashboard.spec.ts`

**Interfaces:**
- Consumes: `requireDriver`, `driverForAction` (task 8), `readDriverForm` (task 3), `driverColumns`, `syncDriverServices`, `DriverFields`, `useFormAction`, `SubmitButton`, `ResultNotice` (tasks 5, 8 and 9), `invalidateProfile` (task 2), `DRIVER_PHOTOS_BUCKET` (`@/lib/data/photos`), `listServices`, `formatPhone`, `isArMobile`, `DriverAvatar`.
- Produces:
  - `@/lib/domain/photo`: `PHOTO_SIZE = 512`, `MAX_PHOTO_BYTES` (2 MB), `MAX_ORIGINAL_PHOTO_BYTES` (20 MB), `ORIGINAL_PHOTO_TYPES`, `UPLOAD_PHOTO_TYPES`, `type UploadPhotoType`, `checkOriginalPhoto({ type, size }): string | null`, `isUploadPhotoType(type)`, `checkUploadedPhoto({ type, size }): string | null`, `squareCrop(width, height)`, `outputSide(cropSize)`, `photoPath(driverId, id, type)`, `isOwnPhotoPath(path, driverId)`.
  - `@/lib/browser/resize-photo`: `resizePhoto(file: File): Promise<File>` (browser only).
  - `updateProfile(previous, form): Promise<ActionResult>` and `uploadPhoto(previous, form): Promise<ActionResult<{ photoPath: string }>>` (`src/app/panel/perfil/actions.ts`).

- [ ] **Step 1: Write the failing test**

Create `src/lib/domain/photo.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import {
  checkOriginalPhoto,
  checkUploadedPhoto,
  isOwnPhotoPath,
  MAX_ORIGINAL_PHOTO_BYTES,
  MAX_PHOTO_BYTES,
  outputSide,
  photoPath,
  squareCrop,
} from './photo'

describe('checkOriginalPhoto', () => {
  it('accepts JPG, PNG and WebP up to 20 MB', () => {
    expect(checkOriginalPhoto({ type: 'image/jpeg', size: 5_000_000 })).toBeNull()
    expect(checkOriginalPhoto({ type: 'image/png', size: 1 })).toBeNull()
    expect(checkOriginalPhoto({ type: 'image/webp', size: MAX_ORIGINAL_PHOTO_BYTES })).toBeNull()
  })

  it('rejects other types, empty files and huge ones', () => {
    expect(checkOriginalPhoto({ type: 'application/pdf', size: 10 })).toBe('Elegí una foto en JPG, PNG o WebP.')
    expect(checkOriginalPhoto({ type: 'image/svg+xml', size: 10 })).not.toBeNull()
    expect(checkOriginalPhoto({ type: 'image/jpeg', size: 0 })).not.toBeNull()
    expect(checkOriginalPhoto({ type: 'image/jpeg', size: MAX_ORIGINAL_PHOTO_BYTES + 1 })).not.toBeNull()
  })
})

describe('checkUploadedPhoto', () => {
  it('only WebP or JPEG up to 2 MB reach Storage', () => {
    expect(checkUploadedPhoto({ type: 'image/webp', size: 80_000 })).toBeNull()
    expect(checkUploadedPhoto({ type: 'image/jpeg', size: MAX_PHOTO_BYTES })).toBeNull()
    expect(checkUploadedPhoto({ type: 'image/png', size: 80_000 })).not.toBeNull()
    expect(checkUploadedPhoto({ type: 'image/webp', size: MAX_PHOTO_BYTES + 1 })).not.toBeNull()
    expect(checkUploadedPhoto({ type: 'image/webp', size: 0 })).not.toBeNull()
  })
})

describe('squareCrop and outputSide', () => {
  it('crops the center of a landscape or portrait photo', () => {
    expect(squareCrop(4000, 3000)).toEqual({ x: 500, y: 0, size: 3000 })
    expect(squareCrop(3000, 4000)).toEqual({ x: 0, y: 500, size: 3000 })
    expect(squareCrop(600, 600)).toEqual({ x: 0, y: 0, size: 600 })
  })

  it('shrinks to 512 px but never upscales', () => {
    expect(outputSide(3000)).toBe(512)
    expect(outputSide(300)).toBe(300)
  })
})

describe('photo paths', () => {
  it('goes in the driver folder with the extension of the type', () => {
    expect(photoPath('d1', 'u1', 'image/webp')).toBe('d1/u1.webp')
    expect(photoPath('d1', 'u1', 'image/jpeg')).toBe('d1/u1.jpg')
  })

  it('only the own folder counts as own', () => {
    expect(isOwnPhotoPath('d1/u1.webp', 'd1')).toBe(true)
    expect(isOwnPhotoPath('d2/u1.webp', 'd1')).toBe(false)
    expect(isOwnPhotoPath('d1/../d2/u1.webp', 'd1')).toBe(false)
  })
})
```

```bash
pnpm test src/lib/domain/photo.test.ts
```

Expected: FAIL, `Failed to resolve import "./photo"`.

- [ ] **Step 2: Photo rules and the browser resize**

Create `src/lib/domain/photo.ts`:

```ts
/** Side of the uploaded photo (spec 12: "about 512 px"). Avatars are round, so the photo is square. */
export const PHOTO_SIZE = 512

/** Limit of what reaches Storage (spec 12 and the driver-photos bucket: 2 MB). */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024

/** Limit of the picked original. Phone photos weigh 3 to 8 MB; the browser shrinks them before uploading. */
export const MAX_ORIGINAL_PHOTO_BYTES = 20 * 1024 * 1024

export const ORIGINAL_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const UPLOAD_PHOTO_TYPES = ['image/webp', 'image/jpeg'] as const
export type UploadPhotoType = (typeof UPLOAD_PHOTO_TYPES)[number]

type FileInfo = { type: string; size: number }

/** Checks the picked original before resizing it in the browser. Returns the Spanish message or null. */
export function checkOriginalPhoto({ type, size }: FileInfo): string | null {
  if (!(ORIGINAL_PHOTO_TYPES as readonly string[]).includes(type)) return 'Elegí una foto en JPG, PNG o WebP.'
  if (size === 0) return 'La foto está vacía. Probá con otra.'
  if (size > MAX_ORIGINAL_PHOTO_BYTES) return 'La foto pesa demasiado (máximo 20 MB). Probá con otra.'
  return null
}

export function isUploadPhotoType(type: string): type is UploadPhotoType {
  return (UPLOAD_PHOTO_TYPES as readonly string[]).includes(type)
}

/** Checks the resized photo on the server, before uploading it to Storage. */
export function checkUploadedPhoto({ type, size }: FileInfo): string | null {
  if (!isUploadPhotoType(type)) return 'La foto tiene que estar en WebP o JPG.'
  if (size === 0 || size > MAX_PHOTO_BYTES) return 'La foto tiene que pesar menos de 2 MB.'
  return null
}

/** Centered square crop of an image. */
export function squareCrop(width: number, height: number): { x: number; y: number; size: number } {
  const size = Math.min(width, height)
  return { x: Math.floor((width - size) / 2), y: Math.floor((height - size) / 2), size }
}

/** Side of the output: never upscales a small photo. */
export function outputSide(cropSize: number): number {
  return Math.min(PHOTO_SIZE, cropSize)
}

/** Storage path: `{driver_id}/{uuid}.webp` (spec 7). Browsers that cannot encode WebP upload JPEG. */
export function photoPath(driverId: string, id: string, type: UploadPhotoType): string {
  return `${driverId}/${id}.${type === 'image/webp' ? 'webp' : 'jpg'}`
}

/** Only photos inside the driver's own folder are deleted when replaced. */
export function isOwnPhotoPath(path: string, driverId: string): boolean {
  return path.startsWith(`${driverId}/`) && !path.includes('..')
}
```

Create `src/lib/browser/resize-photo.ts`:

```ts
import { outputSide, squareCrop } from '@/lib/domain/photo'

const QUALITY = 0.85

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY))
}

/**
 * Crops the photo to a centered square, shrinks it to 512 px at most and encodes it as WebP
 * (spec 12). A browser that cannot encode WebP returns PNG from toBlob: then it uses JPEG.
 * createImageBitmap applies the EXIF orientation of phone photos.
 */
export async function resizePhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file)
  try {
    const crop = squareCrop(bitmap.width, bitmap.height)
    const side = outputSide(crop.size)
    const canvas = document.createElement('canvas')
    canvas.width = side
    canvas.height = side
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D is not available')
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, crop.x, crop.y, crop.size, crop.size, 0, 0, side, side)

    const webp = await toBlob(canvas, 'image/webp')
    const blob = webp?.type === 'image/webp' ? webp : await toBlob(canvas, 'image/jpeg')
    if (!blob) throw new Error('Could not encode the photo')
    return new File([blob], blob.type === 'image/webp' ? 'photo.webp' : 'photo.jpg', { type: blob.type })
  } finally {
    bitmap.close()
  }
}
```

```bash
pnpm test
```

Expected: `Tests  324 passed (324)`.

- [ ] **Step 3: Room for the photo in a Server Action**

The resized photo weighs 50 to 150 KB, but the server accepts up to the bucket's 2 MB, and Server Actions cap the body at 1 MB by default (`02-guides/server-actions.md`, "Security"). Replace `next.config.ts` with:

```ts
import type { NextConfig } from 'next'
import { DEFAULT_TOWN } from './src/lib/config/app'
import { securityHeaders } from './src/lib/config/security'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  poweredByHeader: false,
  experimental: {
    // The resized photo (~512 px WebP) weighs 50–150 KB; the limit matches the bucket (2 MB) plus the multipart overhead.
    serverActions: { bodySizeLimit: '2.1mb' },
  },
  async redirects() {
    // Temporary (307): once there are more towns, `/` becomes a town picker.
    return [{ source: '/', destination: `/${DEFAULT_TOWN}`, permanent: false }]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321',
          development: process.env.NODE_ENV !== 'production',
        }),
      },
    ]
  },
}

export default nextConfig
```

- [ ] **Step 4: The profile actions**

Create `src/app/panel/perfil/actions.ts`:

```ts
'use server'

import { driverColumns, syncDriverServices } from '@/lib/actions/drivers'
import { invalidateProfile } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { driverForAction } from '@/lib/auth/driver'
import { DRIVER_PHOTOS_BUCKET } from '@/lib/data/photos'
import { checkUploadedPhoto, isOwnPhotoPath, isUploadPhotoType, photoPath } from '@/lib/domain/photo'
import { readDriverForm } from '@/lib/validation/driver'

export async function updateProfile(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const parsed = readDriverForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { supabase, driverId, town } = context
  const { error } = await supabase.from('drivers').update(driverColumns(parsed.data)).eq('id', driverId)
  if (error) return failureFromPostgres(error)
  const servicesError = await syncDriverServices(supabase, driverId, parsed.data.services)
  invalidateProfile(town.id, driverId)
  if (servicesError) return failureFromPostgres(servicesError)
  return success(undefined)
}

/**
 * Receives the photo already resized in the browser (~512 px WebP) and uploads it with the driver's
 * session: the Storage policies only allow their own {driver_id}/ folder. Each upload is a new
 * {uuid} path (public CDN cache without invalidation); the previous photo is deleted afterwards.
 */
export async function uploadPhoto(
  _previous: ActionResult<{ photoPath: string }> | null,
  form: FormData,
): Promise<ActionResult<{ photoPath: string }>> {
  const context = await driverForAction()
  if (isFailure(context)) return context

  const photo = form.get('photo')
  if (!(photo instanceof File)) return failure('invalid', 'Elegí una foto.')
  const problem = checkUploadedPhoto(photo)
  if (problem || !isUploadPhotoType(photo.type)) return failure('invalid', problem ?? 'La foto tiene que estar en WebP o JPG.')

  const { supabase, driverId, town } = context
  const storage = supabase.storage.from(DRIVER_PHOTOS_BUCKET)
  const path = photoPath(driverId, crypto.randomUUID(), photo.type)
  const uploaded = await storage.upload(path, photo, { contentType: photo.type, cacheControl: '31536000', upsert: false })
  if (uploaded.error) {
    console.error(`[perfil] could not upload the photo: ${uploaded.error.message}`)
    return failure('internal', 'No pudimos subir la foto. Probá de nuevo en unos segundos.')
  }

  const previous = await supabase.from('drivers').select('photo_path').eq('id', driverId).single()
  const updated = await supabase.from('drivers').update({ photo_path: path }).eq('id', driverId)
  if (updated.error) {
    await storage.remove([path])
    return failureFromPostgres(updated.error)
  }

  const oldPath = previous.data?.photo_path
  if (oldPath && isOwnPhotoPath(oldPath, driverId)) {
    const removed = await storage.remove([oldPath])
    if (removed.error) console.error(`[perfil] could not delete the previous photo: ${removed.error.message}`)
  }

  invalidateProfile(town.id, driverId)
  return success({ photoPath: path })
}
```

- [ ] **Step 5: The profile page**

Create `src/app/panel/perfil/profile-form.tsx`:

```tsx
'use client'

import { DriverFields, type DriverFieldValues } from '@/components/forms/driver-fields'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import type { Service } from '@/lib/data/types'
import { updateProfile } from './actions'

export function ProfileForm({
  services,
  values,
  disabled,
}: {
  services: Service[]
  values: DriverFieldValues
  disabled: boolean
}) {
  const { result, version, onSubmit, pending } = useFormAction(updateProfile)
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  return (
    <section aria-labelledby="data-title" className="flex flex-col gap-4">
      <h2 id="data-title" className="text-lg font-semibold">
        Mis datos
      </h2>
      <form key={version} onSubmit={onSubmit} method="post" className="flex flex-col gap-6">
        <fieldset disabled={disabled} className="flex flex-col gap-6">
          <DriverFields services={services} values={values} errors={errors} />
          <SubmitButton pending={pending}>Guardar cambios</SubmitButton>
        </fieldset>
      </form>
      <ResultNotice result={result} success="Guardamos tus datos." />
    </section>
  )
}
```

Create `src/app/panel/perfil/photo-uploader.tsx`:

```tsx
'use client'

import { startTransition, useActionState, useId, useState } from 'react'
import { DriverAvatar } from '@/components/driver-avatar'
import { ResultNotice } from '@/components/forms/result-notice'
import { resizePhoto } from '@/lib/browser/resize-photo'
import { checkOriginalPhoto, ORIGINAL_PHOTO_TYPES } from '@/lib/domain/photo'
import { uploadPhoto } from './actions'

/** Picks a photo, checks type and size, shrinks it to ~512 px WebP in the browser and uploads it (spec 12). */
export function PhotoUploader({ name, photoPath, disabled }: { name: string; photoPath: string | null; disabled: boolean }) {
  const id = useId()
  const [result, dispatch, uploading] = useActionState(uploadPhoto, null)
  const [problem, setProblem] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)

  async function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const error = checkOriginalPhoto(file)
    if (error) {
      setProblem(error)
      return
    }
    setProblem(null)
    setPreparing(true)
    try {
      const form = new FormData()
      form.set('photo', await resizePhoto(file))
      startTransition(() => dispatch(form))
    } catch {
      setProblem('No pudimos leer la foto. Probá con otra.')
    } finally {
      setPreparing(false)
    }
  }

  const busy = preparing || uploading
  return (
    <section aria-labelledby="photo-title" className="flex flex-col gap-3">
      <h2 id="photo-title" className="text-lg font-semibold">
        Foto
      </h2>
      <div className="flex items-center gap-4">
        <DriverAvatar name={name} photoPath={photoPath} size="large" />
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor={id} className="text-sm font-medium">
            {photoPath ? 'Cambiar la foto' : 'Subir una foto'}
          </label>
          <input
            id={id}
            type="file"
            accept={ORIGINAL_PHOTO_TYPES.join(',')}
            onChange={choose}
            disabled={disabled || busy}
            aria-describedby={`${id}-hint`}
            className="text-sm file:mr-3 file:h-11 file:rounded-lg file:border-0 file:bg-accent file:px-4 file:font-medium file:text-white"
          />
          <p id={`${id}-hint`} className="text-sm opacity-80">
            JPG, PNG o WebP. La achicamos antes de subirla.
          </p>
        </div>
      </div>
      {busy ? <p role="status">Subiendo la foto…</p> : null}
      {problem ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-900">
          {problem}
        </p>
      ) : (
        <ResultNotice result={result} success="Listo, actualizamos tu foto." />
      )}
    </section>
  )
}
```

Create `src/app/panel/perfil/page.tsx`:

```tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { Skeleton } from '@/components/skeleton'
import { requireDriver } from '@/lib/auth/driver'
import { listServices } from '@/lib/data/services'
import { formatPhone, isArMobile } from '@/lib/domain/phone'
import { PhotoUploader } from './photo-uploader'
import { ProfileForm } from './profile-form'

export const metadata: Metadata = { title: 'Perfil' }

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-6 py-4">
      <h1 className="text-2xl font-semibold">Mi perfil</h1>
      <Suspense fallback={<Skeleton className="h-[48rem]" />}>
        <Profile />
      </Suspense>
    </div>
  )
}

async function Profile() {
  const { driver } = await requireDriver('/panel/perfil')
  const services = await listServices()
  const disabled = driver.status === 'suspended'
  return (
    <>
      {driver.status === 'active' && driver.visible ? (
        <Link href={`/${driver.town.slug}/conductores/${driver.slug}`} className="text-sm underline">
          Ver mi perfil público
        </Link>
      ) : null}
      <PhotoUploader name={driver.name} photoPath={driver.photoPath} disabled={disabled} />
      <ProfileForm
        services={services}
        disabled={disabled}
        values={{
          name: driver.name,
          phone: formatPhone(driver.phone),
          phoneIsMobile: isArMobile(driver.phone),
          whatsapp: driver.whatsapp ? formatPhone(driver.whatsapp) : '',
          bio: driver.bio ?? '',
          vehicleMake: driver.vehicle.make ?? '',
          vehicleModel: driver.vehicle.model ?? '',
          vehicleColor: driver.vehicle.color ?? '',
          vehicleSeats: driver.vehicle.seats ? String(driver.vehicle.seats) : '',
          services: driver.services,
        }}
      />
    </>
  )
}
```

- [ ] **Step 6: E2E (they run in CI after the push)**

Append to `e2e/driver-dashboard.spec.ts`:

```ts
test('the profile and the photo change the public profile', async ({ page }) => {
  const bio = `Viajes en el pueblo y a Rosario (${Date.now().toString(36)}).`
  await page.goto('/panel/perfil')
  await page.getByLabel('Presentación (opcional)').fill(bio)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Guardamos tus datos.')).toBeVisible()

  // A 1×1 PNG: the browser crops it, encodes it as WebP and the action uploads it to Storage.
  await page.getByLabel(/^(Subir una foto|Cambiar la foto)$/).setInputFiles({
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
  })
  await expect(page.getByText('Listo, actualizamos tu foto.')).toBeVisible()

  await page.goto('/totoras/conductores/ana-perez')
  await expect(page.getByText(bio)).toBeVisible()
  await expect(page.locator('img[src*="/driver-photos/"]').first()).toBeVisible()
})
```

- [ ] **Step 7: Verify locally**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
```

Expected: `Tests  324 passed (324)`; no lint or type errors; the build prints `Experiments (use with caution): · serverActions` and lists `◐ /panel/perfil`.

By hand (task 6 done and a claimed or registered driver, task 9 or 10): in `pnpm dev`, open `/panel/perfil`, change the bio and save ("Guardamos tus datos."), then pick a phone photo of several MB: "Subiendo la foto…" and then "Listo, actualizamos tu foto.". In DevTools → Network, the action's request weighs under 200 KB and Storage holds `driver-photos/<driver id>/<uuid>.webp`. Picking a PDF shows "Elegí una foto en JPG, PNG o WebP." without uploading anything.

- [ ] **Step 8: Commit**

```bash
git add src/lib/domain/photo.ts src/lib/domain/photo.test.ts src/lib/browser next.config.ts src/app/panel/perfil e2e/driver-dashboard.spec.ts
git commit -m "feat(panel): let drivers edit their profile and photo

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

### Task 12: Own fares

`/panel/tarifas`: the driver's price per destination (spec 8.3). Empty means "use the reference fare". Only what changed is written.

**Files:**
- Create: `src/lib/validation/fare-fields.ts`, `src/lib/validation/fares.ts`, `src/lib/validation/fares.test.ts`
- Modify: `src/lib/data/panel.ts`
- Create: `src/app/panel/tarifas/page.tsx`, `src/app/panel/tarifas/actions.ts`, `src/app/panel/tarifas/fares-form.tsx`
- Modify: `e2e/driver-dashboard.spec.ts`

**Interfaces:**
- Consumes: `optionalPriceField`, `optionalText`, `formText` (task 3), `priceInputText`, `formatPrice`, `ageText`, `fareAge`, `getFares` (plan 2), `requireDriver`, `driverForAction`, `invalidateFares`, `Field`, `SubmitButton`, `useFormAction`, `serverNow`.
- Produces:
  - `@/lib/validation/fare-fields`: `priceFieldName(destinationId)` (`price:<id>`), `noteFieldName(destinationId)` (`note:<id>`); no Zod, so the Client Component can import it.
  - `@/lib/validation/fares`: `type OwnFare = { destinationId; price; note }`, `type SubmittedFare` (`price: number | null`), `readFaresForm(form, destinationIds)`, `diffFares(current, submitted): { upserts: OwnFare[]; deletes: string[] }`.
  - `@/lib/data/panel`: `type OwnFareRow = OwnFare & { updatedAt }`, `listOwnFares(driverId): Promise<OwnFareRow[]>`.
  - `saveFares(previous, form): Promise<ActionResult<{ changed: number }>>`.

- [ ] **Step 1: Write the failing test**

Create `src/lib/validation/fares.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { diffFares, readFaresForm } from './fares'

const IDS = ['dest-1', 'dest-2', 'dest-3']

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.append(name, value)
  return data
}

describe('readFaresForm', () => {
  it('reads one price and note per destination; empty means no own fare', () => {
    const result = readFaresForm(
      form({ 'price:dest-1': '48.000', 'note:dest-1': ' Ida y vuelta ', 'price:dest-2': '', 'note:dest-2': '' }),
      IDS,
    )
    expect(result.data).toEqual([
      { destinationId: 'dest-1', price: 48000, note: 'Ida y vuelta' },
      { destinationId: 'dest-2', price: null, note: null },
      { destinationId: 'dest-3', price: null, note: null },
    ])
  })

  it('keys the errors by field name', () => {
    const result = readFaresForm(form({ 'price:dest-1': 'caro', 'note:dest-2': 'sin precio' }), IDS)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({
      'price:dest-1': 'Escribí el precio en pesos, sin centavos (por ejemplo 45.000).',
    })
  })

  it('a note without a price is an error', () => {
    const result = readFaresForm(form({ 'note:dest-2': 'sin precio' }), IDS)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({ 'price:dest-2': 'Escribí el precio o borrá la nota.' })
  })
})

describe('diffFares', () => {
  const current = [
    { destinationId: 'dest-1', price: 48000, note: null },
    { destinationId: 'dest-2', price: 20000, note: 'Ida' },
  ]

  it('writes only what changed and deletes what was emptied', () => {
    expect(
      diffFares(current, [
        { destinationId: 'dest-1', price: 48000, note: null },
        { destinationId: 'dest-2', price: null, note: null },
        { destinationId: 'dest-3', price: 55000, note: null },
      ]),
    ).toEqual({ upserts: [{ destinationId: 'dest-3', price: 55000, note: null }], deletes: ['dest-2'] })
  })

  it('a new note is a change', () => {
    expect(diffFares(current, [{ destinationId: 'dest-1', price: 48000, note: 'Con equipaje' }]).upserts).toHaveLength(1)
  })

  it('emptying a destination without an own fare does nothing', () => {
    expect(diffFares([], [{ destinationId: 'dest-1', price: null, note: null }])).toEqual({ upserts: [], deletes: [] })
  })
})
```

```bash
pnpm test src/lib/validation/fares.test.ts
```

Expected: FAIL, `Failed to resolve import "./fares"`.

- [ ] **Step 2: Implement the fares validation**

Create `src/lib/validation/fare-fields.ts`:

```ts
// Field names of the fares form. No Zod here: the form (a Client Component) imports them too.
export const priceFieldName = (destinationId: string) => `price:${destinationId}`
export const noteFieldName = (destinationId: string) => `note:${destinationId}`
```

Create `src/lib/validation/fares.ts`:

```ts
import { z } from 'zod'
import { noteFieldName, priceFieldName } from './fare-fields'
import { formText } from './form-data'
import { optionalPriceField, optionalText } from './price'

/** A driver's own fare as the form edits it. */
export type OwnFare = { destinationId: string; price: number; note: string | null }

/** What the form sent for one destination: price null means "no own fare" (the base fare is shown). */
export type SubmittedFare = { destinationId: string; price: number | null; note: string | null }

/** One price and one note field per destination of the town. Field errors are keyed by field name. */
export function readFaresForm(form: FormData, destinationIds: readonly string[]) {
  const shape = Object.fromEntries(
    destinationIds.flatMap((id) => [
      [priceFieldName(id), optionalPriceField],
      [noteFieldName(id), optionalText(140, 'La nota puede tener hasta 140 caracteres.')],
    ]),
  )
  const raw = Object.fromEntries(Object.keys(shape).map((name) => [name, formText(form, name)]))
  return z
    .object(shape)
    .transform((values, ctx) => {
      const fares: SubmittedFare[] = destinationIds.map((destinationId) => ({
        destinationId,
        price: values[priceFieldName(destinationId)] as number | null,
        note: values[noteFieldName(destinationId)] as string | null,
      }))
      for (const fare of fares) {
        if (fare.price === null && fare.note !== null) {
          ctx.addIssue({ code: 'custom', path: [priceFieldName(fare.destinationId)], message: 'Escribí el precio o borrá la nota.' })
        }
      }
      return fares
    })
    .safeParse(raw)
}

/**
 * What to write: only the fares that changed, so "actualizado hace X días" (spec 8.3) keeps its
 * meaning when the driver saves the form after changing a single price.
 */
export function diffFares(current: readonly OwnFare[], submitted: readonly SubmittedFare[]): { upserts: OwnFare[]; deletes: string[] } {
  const byDestination = new Map(current.map((fare) => [fare.destinationId, fare]))
  const upserts: OwnFare[] = []
  const deletes: string[] = []
  for (const fare of submitted) {
    const existing = byDestination.get(fare.destinationId)
    if (fare.price === null) {
      if (existing) deletes.push(fare.destinationId)
    } else if (!existing || existing.price !== fare.price || existing.note !== fare.note) {
      upserts.push({ destinationId: fare.destinationId, price: fare.price, note: fare.note })
    }
  }
  return { upserts, deletes }
}
```

```bash
pnpm test
```

Expected: `Tests  330 passed (330)`.

- [ ] **Step 3: Read the own fares**

In `src/lib/data/panel.ts`, add `import type { OwnFare } from '@/lib/validation/fares'` after the `createServerSupabaseClient` import, and append:

```ts
export type OwnFareRow = OwnFare & { updatedAt: string }

export async function listOwnFares(driverId: string): Promise<OwnFareRow[]> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('fares').select('destination_id, price, note, updated_at').eq('driver_id', driverId)
  if (error) throw new Error(`Could not read the own fares: ${error.message}`)
  return data.map((row) => ({ destinationId: row.destination_id, price: row.price, note: row.note, updatedAt: row.updated_at }))
}
```

- [ ] **Step 4: The action and the page**

Create `src/app/panel/tarifas/actions.ts`:

```ts
'use server'

import { invalidateFares } from '@/lib/actions/invalidate'
import { failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { driverForAction } from '@/lib/auth/driver'
import { diffFares, readFaresForm } from '@/lib/validation/fares'

/** Own fare per destination (spec 8.3). An empty price deletes the own fare: the base fare shows again. */
export async function saveFares(
  _previous: ActionResult<{ changed: number }> | null,
  form: FormData,
): Promise<ActionResult<{ changed: number }>> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const { supabase, driverId, town } = context

  const destinations = await supabase.from('destinations').select('id').eq('town_id', town.id)
  if (destinations.error) return failureFromPostgres(destinations.error)
  const parsed = readFaresForm(
    form,
    destinations.data.map((destination) => destination.id),
  )
  if (!parsed.success) return failureFromZod(parsed.error)

  const current = await supabase.from('fares').select('destination_id, price, note').eq('driver_id', driverId)
  if (current.error) return failureFromPostgres(current.error)
  const { upserts, deletes } = diffFares(
    current.data.map((fare) => ({ destinationId: fare.destination_id, price: fare.price, note: fare.note })),
    parsed.data,
  )

  if (upserts.length > 0) {
    const { error } = await supabase.from('fares').upsert(
      upserts.map((fare) => ({
        town_id: town.id,
        destination_id: fare.destinationId,
        driver_id: driverId,
        price: fare.price,
        note: fare.note,
      })),
      { onConflict: 'destination_id,driver_id' },
    )
    if (error) return failureFromPostgres(error)
  }
  if (deletes.length > 0) {
    const { error } = await supabase.from('fares').delete().eq('driver_id', driverId).in('destination_id', deletes)
    if (error) return failureFromPostgres(error)
  }

  const changed = upserts.length + deletes.length
  if (changed > 0) invalidateFares(town.id)
  return success({ changed })
}
```

The upsert's `onConflict: 'destination_id,driver_id'` matches `fares_unique` (`unique nulls not distinct`). The `touch_updated_at` trigger refreshes `updated_at` only on the rows that are actually written.

Create `src/app/panel/tarifas/fares-form.tsx`:

```tsx
'use client'

import { Field } from '@/components/forms/field'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import { fareAge } from '@/lib/domain/fares'
import { ageText, formatPrice, priceInputText } from '@/lib/domain/format'
import { noteFieldName, priceFieldName } from '@/lib/validation/fare-fields'
import { saveFares } from './actions'

export type FareRow = {
  destinationId: string
  name: string
  basePrice: number | null
  own: { price: number; note: string | null; updatedAt: string } | null
}

/** Age of the own fare (spec 8.3), or what the public profile shows when the field is empty. */
function priceHint(row: FareRow, now: Date): string {
  if (row.own) {
    const age = fareAge(row.own.updatedAt, now)
    return age.stale ? `${ageText(age.days)} · Puede estar desactualizada` : ageText(age.days)
  }
  return row.basePrice !== null
    ? `Vacío: se muestra la tarifa de referencia (${formatPrice(row.basePrice)}).`
    : 'Vacío: se muestra "Consultar".'
}

/** `now` comes from the server (ISO): the fare age is computed without reading the time during render. */
export function FaresForm({ rows, now, disabled }: { rows: FareRow[]; now: string; disabled: boolean }) {
  const { result, version, onSubmit, pending } = useFormAction(saveFares)
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  return (
    <>
      <form key={version} onSubmit={onSubmit} method="post" className="flex flex-col gap-6">
        <fieldset disabled={disabled} className="flex flex-col gap-6">
          {rows.map((row) => (
            <fieldset key={row.destinationId} className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
              <legend className="px-1 font-semibold">{row.name}</legend>
              <Field
                label="Tu precio"
                name={priceFieldName(row.destinationId)}
                inputMode="numeric"
                defaultValue={row.own ? priceInputText(row.own.price) : ''}
                hint={priceHint(row, new Date(now))}
                error={errors[priceFieldName(row.destinationId)]}
              />
              <Field
                label="Nota (opcional)"
                name={noteFieldName(row.destinationId)}
                maxLength={140}
                defaultValue={row.own?.note ?? ''}
                error={errors[noteFieldName(row.destinationId)]}
              />
            </fieldset>
          ))}
          <SubmitButton pending={pending}>Guardar tarifas</SubmitButton>
        </fieldset>
      </form>
      {result?.ok ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-900">
          {result.data.changed > 0 ? 'Guardamos tus tarifas.' : 'No había cambios para guardar.'}
        </p>
      ) : result ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-900">
          {result.error.message}
        </p>
      ) : null}
    </>
  )
}
```

Create `src/app/panel/tarifas/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Skeleton } from '@/components/skeleton'
import { requireDriver } from '@/lib/auth/driver'
import { getFares } from '@/lib/data/fares'
import { listOwnFares } from '@/lib/data/panel'
import { serverNow } from '@/lib/time'
import { FaresForm } from './fares-form'

export const metadata: Metadata = { title: 'Tarifas' }

export default function PanelFaresPage() {
  return (
    <div className="flex flex-col gap-4 py-4">
      <h1 className="text-2xl font-semibold">Mis tarifas</h1>
      <p className="text-sm opacity-80">
        Tu precio por destino. Si dejás uno vacío, tu perfil muestra la tarifa de referencia de la localidad.
      </p>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Fares />
      </Suspense>
    </div>
  )
}

async function Fares() {
  const { driver } = await requireDriver('/panel/tarifas')
  // Destinations and base fares from the public cache; the own ones with the session (they may be hidden).
  const [{ destinations, fares }, own, now] = await Promise.all([getFares(driver.town.id), listOwnFares(driver.id), serverNow()])
  if (destinations.length === 0) {
    return <EmptyState title="Todavía no hay destinos cargados">La administración los carga para tu localidad.</EmptyState>
  }

  const base = new Map(fares.filter((fare) => fare.driverId === null).map((fare) => [fare.destinationId, fare.price]))
  const ownByDestination = new Map(own.map((fare) => [fare.destinationId, fare]))
  const rows = destinations.map((destination) => ({
    destinationId: destination.id,
    name: destination.name,
    basePrice: base.get(destination.id) ?? null,
    own: ownByDestination.get(destination.id) ?? null,
  }))
  return <FaresForm rows={rows} now={now.toISOString()} disabled={driver.status === 'suspended'} />
}
```

- [ ] **Step 5: E2E (they run in CI after the push)**

Append to `e2e/driver-dashboard.spec.ts`:

```ts
test('an own fare replaces the reference fare on the public profile', async ({ page }) => {
  const price = 21_000 + (Date.now() % 1000)
  const text = new Intl.NumberFormat('es-AR').format(price)
  await page.goto('/panel/tarifas')
  await page.getByRole('group', { name: 'Cañada de Gómez' }).getByLabel('Tu precio').fill(text)
  await page.getByRole('button', { name: 'Guardar tarifas' }).click()
  await expect(page.getByText('Guardamos tus tarifas.')).toBeVisible()

  await page.goto('/totoras/conductores/ana-perez')
  await expect(page.getByRole('region', { name: 'Tarifas' })).toContainText(text)
})
```

- [ ] **Step 6: Verify and commit**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
git add src/lib/validation/fare-fields.ts src/lib/validation/fares.ts src/lib/validation/fares.test.ts src/lib/data/panel.ts src/app/panel/tarifas e2e/driver-dashboard.spec.ts
git commit -m "feat(panel): let drivers set their own fares

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Expected: `Tests  330 passed (330)`; no lint or type errors; the build lists `◐ /panel/tarifas`.

---

### Task 13: Shared rides

`/panel/viajes` (spec 8.4): publish on one or several dates, duplicate, adjust available seats and cancel.

**Files:**
- Modify: `src/lib/domain/shared-rides.ts`, `src/lib/domain/shared-rides.test.ts`
- Create: `src/lib/validation/shared-ride.ts`, `src/lib/validation/shared-ride.test.ts`
- Modify: `src/lib/data/panel.ts`
- Create: `src/app/panel/viajes/page.tsx`, `actions.ts`, `publish-form.tsx`, `ride-controls.tsx`, `own-ride-card.tsx` (all under `src/app/panel/viajes/`)
- Modify: `e2e/driver-dashboard.spec.ts`

**Interfaces:**
- Consumes: `minutesFromTime`, `instantFromLocal`, `addDays`, `localParts`, `toIsoDate`, `longDate`, `shortTime`, `capitalize`, `formatPrice`, `priceInputText`, `priceField`, `optionalText`, `formText`, `formTexts`, `requireDriver`, `driverForAction`, `invalidateSharedRides`, `Field`, `TextAreaField`, `SubmitButton`, `ResultNotice`, `useFormAction`, `serverNow`, `EmptyState`.
- Produces:
  - `@/lib/domain/shared-rides`: `PUBLISH_WINDOW_DAYS = 14`, `publishDates(today, days?): string[]`, `publishDateLabel(date, today, timeZone): string`.
  - `@/lib/validation/shared-ride`: `type NewSharedRide`, `type PublishContext = { timeZone; now; allowedDates }`, `sharedRideSchema(context): z.ZodType<NewSharedRide[]>`, `readSharedRideForm(form, context)`, `readSeatsForm(form)` (`rideId`, `availableSeats`), `readRideIdForm(form)`.
  - `@/lib/data/panel`: `type OwnSharedRide`, `listOwnSharedRides(driverId, from): Promise<OwnSharedRide[]>`.
  - `publishRides(previous, form): Promise<ActionResult<{ ids: string[] }>>`, `updateSeats(previous, form): Promise<ActionResult>`, `cancelRide(previous, form): Promise<ActionResult>`.

- [ ] **Step 1: Write the failing tests**

Replace `src/lib/domain/shared-rides.test.ts` with:

```ts
import { describe, expect, it } from 'vitest'
import {
  groupByDay,
  PUBLISH_WINDOW_DAYS,
  publishDateLabel,
  publishDates,
  seatOptions,
  seatsText,
  upcomingRides,
} from './shared-rides'

const AR = 'America/Argentina/Buenos_Aires'

describe('upcomingRides', () => {
  it('drops the ones that already left and sorts by departure', () => {
    const rides = [
      { id: 'late', departsAt: '2026-12-01T20:00:00Z' },
      { id: 'past', departsAt: '2026-12-01T10:00:00Z' },
      { id: 'early', departsAt: '2026-12-01T13:00:00Z' },
    ]
    expect(upcomingRides(rides, new Date('2026-12-01T12:00:00Z')).map((r) => r.id)).toEqual(['early', 'late'])
  })
})

describe('groupByDay', () => {
  it('groups by the local departure date', () => {
    const rides = [
      { id: 'a', departsAt: '2026-12-01T12:00:00Z' }, // 09:00 on 12/1 in Argentina
      { id: 'b', departsAt: '2026-12-02T01:00:00Z' }, // 22:00 on 12/1 in Argentina
      { id: 'c', departsAt: '2026-12-02T10:00:00Z' }, // 07:00 on 12/2
    ]
    expect(groupByDay(rides, AR).map((g) => [g.date, g.rides.map((r) => r.id)])).toEqual([
      ['2026-12-01', ['a', 'b']],
      ['2026-12-02', ['c']],
    ])
  })
})

describe('seatsText', () => {
  it.each([
    [0, 'Completo'],
    [1, '1 lugar libre'],
    [3, '3 lugares libres'],
  ])('%i → %s', (available, expected) => {
    expect(seatsText(available)).toBe(expected)
  })
})

describe('seatOptions', () => {
  it('offers from 1 up to the available seats, with a maximum of 4', () => {
    expect(seatOptions(0)).toEqual([])
    expect(seatOptions(2)).toEqual([1, 2])
    expect(seatOptions(6)).toEqual([1, 2, 3, 4])
  })
})

describe('publishDates', () => {
  it('offers two weeks from today, crossing months', () => {
    const dates = publishDates('2026-11-29')
    expect(dates).toHaveLength(PUBLISH_WINDOW_DAYS)
    expect(dates.slice(0, 3)).toEqual(['2026-11-29', '2026-11-30', '2026-12-01'])
    expect(dates.at(-1)).toBe('2026-12-12')
  })
})

describe('publishDateLabel', () => {
  it('names today and tomorrow, and capitalizes the rest', () => {
    expect(publishDateLabel('2026-11-29', '2026-11-29', AR)).toBe('Hoy, domingo 29 de noviembre')
    expect(publishDateLabel('2026-11-30', '2026-11-29', AR)).toBe('Mañana, lunes 30 de noviembre')
    expect(publishDateLabel('2026-12-01', '2026-11-29', AR)).toBe('Martes 1 de diciembre')
  })
})
```

Create `src/lib/validation/shared-ride.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { readRideIdForm, readSeatsForm, readSharedRideForm } from './shared-ride'

const AR = 'America/Argentina/Buenos_Aires'
const NOW = new Date('2026-11-29T15:00:00Z') // 12:00 in Argentina
const ALLOWED = ['2026-11-29', '2026-11-30', '2026-12-01']
const CONTEXT = { timeZone: AR, now: NOW, allowedDates: ALLOWED }

function form(values: Record<string, string | string[]>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(name, item)
  }
  return data
}

const VALID = {
  origin: 'Totoras',
  destination: 'Rosario',
  time: '07:00',
  dates: ['2026-12-01', '2026-11-30'],
  totalSeats: '4',
  price: '12.000',
  meetingPoint: 'Plaza San Martín',
  notes: '',
}

describe('readSharedRideForm', () => {
  it('creates one ride per date, sorted, at the local time of the town', () => {
    const result = readSharedRideForm(form(VALID), CONTEXT)
    expect(result.data).toEqual([
      {
        origin: 'Totoras',
        destination: 'Rosario',
        departsAt: '2026-11-30T10:00:00.000Z',
        totalSeats: 4,
        pricePerPerson: 12000,
        meetingPoint: 'Plaza San Martín',
        notes: null,
      },
      expect.objectContaining({ departsAt: '2026-12-01T10:00:00.000Z' }),
    ])
  })

  it('ignores a repeated date', () => {
    const result = readSharedRideForm(form({ ...VALID, dates: ['2026-11-30', '2026-11-30'] }), CONTEXT)
    expect(result.data).toHaveLength(1)
  })

  it('rejects a departure that already passed', () => {
    const result = readSharedRideForm(form({ ...VALID, dates: ['2026-11-29'], time: '11:59' }), CONTEXT)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({ time: 'Esa salida ya pasó. Cambiá la hora o sacá la fecha de hoy.' })
  })

  it('accepts later today', () => {
    expect(readSharedRideForm(form({ ...VALID, dates: ['2026-11-29'], time: '18:30' }), CONTEXT).success).toBe(true)
  })

  it('rejects a date outside the offered ones', () => {
    const result = readSharedRideForm(form({ ...VALID, dates: ['2027-01-15'] }), CONTEXT)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toHaveProperty('dates')
  })

  it('reports the invalid fields together', () => {
    const result = readSharedRideForm(form({ ...VALID, destination: '', dates: [], totalSeats: '0', price: 'gratis' }), CONTEXT)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(['dates', 'destination', 'price', 'totalSeats'])
  })
})

describe('seat and ride id forms', () => {
  const id = '60000000-0000-4000-8000-000000000001'

  it('reads the new number of available seats', () => {
    expect(readSeatsForm(form({ rideId: id, availableSeats: '0' })).data).toEqual({ rideId: id, availableSeats: 0 })
    expect(readSeatsForm(form({ rideId: id, availableSeats: '-1' })).success).toBe(false)
    expect(readSeatsForm(form({ rideId: 'x', availableSeats: '2' })).success).toBe(false)
  })

  it('reads the ride id', () => {
    expect(readRideIdForm(form({ rideId: id })).data).toEqual({ rideId: id })
    expect(readRideIdForm(form({})).success).toBe(false)
  })
})
```

```bash
pnpm test src/lib/domain/shared-rides.test.ts src/lib/validation/shared-ride.test.ts
```

Expected: FAIL: `publishDates is not a function` and `./shared-ride` does not exist.

- [ ] **Step 2: Publish dates**

Replace `src/lib/domain/shared-rides.ts` with:

```ts
import { capitalize, longDate } from './format'
import { addDays, instantFromLocal, localParts, toIsoDate } from './time-zone'

/** Rides that have not departed yet, from the nearest to the furthest (spec 8.4). */
export function upcomingRides<T extends { departsAt: string }>(rides: readonly T[], now: Date): T[] {
  return rides
    .filter((ride) => Date.parse(ride.departsAt) > now.getTime())
    .sort((a, b) => Date.parse(a.departsAt) - Date.parse(b.departsAt))
}

/** Groups ALREADY SORTED rides by their local departure date. */
export function groupByDay<T extends { departsAt: string }>(
  rides: readonly T[],
  timeZone: string,
): { date: string; rides: T[] }[] {
  const groups: { date: string; rides: T[] }[] = []
  for (const ride of rides) {
    const date = toIsoDate(localParts(new Date(ride.departsAt), timeZone))
    const last = groups.at(-1)
    if (last?.date === date) last.rides.push(ride)
    else groups.push({ date, rides: [ride] })
  }
  return groups
}

export function seatsText(available: number): string {
  if (available <= 0) return 'Completo'
  return available === 1 ? '1 lugar libre' : `${available} lugares libres`
}

export const MAX_SEATS_PER_BOOKING = 4

export function seatOptions(available: number, max: number = MAX_SEATS_PER_BOOKING): number[] {
  return Array.from({ length: Math.max(0, Math.min(available, max)) }, (_, index) => index + 1)
}

/** How far ahead a ride can be published (spec 8.4: one row per chosen date). */
export const PUBLISH_WINDOW_DAYS = 14

/** Dates (YYYY-MM-DD) offered in the publish form: from today, in the town's time zone. */
export function publishDates(today: string, days: number = PUBLISH_WINDOW_DAYS): string[] {
  return Array.from({ length: days }, (_, index) => addDays(today, index))
}

/** "Hoy, domingo 29 de noviembre", "Mañana, lunes 30 de noviembre", "Martes 1 de diciembre". */
export function publishDateLabel(date: string, today: string, timeZone: string): string {
  const text = longDate(instantFromLocal(date, 12 * 60, timeZone), timeZone)
  if (date === today) return `Hoy, ${text}`
  if (date === addDays(today, 1)) return `Mañana, ${text}`
  return capitalize(text)
}
```

- [ ] **Step 3: Ride validation**

Create `src/lib/validation/shared-ride.ts`:

```ts
import { z } from 'zod'
import { minutesFromTime } from '@/lib/domain/shifts'
import { instantFromLocal } from '@/lib/domain/time-zone'
import { formText, formTexts } from './form-data'
import { optionalText, priceField } from './price'

export type NewSharedRide = {
  origin: string
  destination: string
  departsAt: string
  totalSeats: number
  pricePerPerson: number
  meetingPoint: string | null
  notes: string | null
}

export type PublishContext = {
  timeZone: string
  now: Date
  /** The dates offered in the form (publishDates): any other date is rejected. */
  allowedDates: readonly string[]
}

const seatsField = (min: number, message: string) =>
  z
    .string()
    .trim()
    .refine((text) => /^\d{1,2}$/.test(text) && Number(text) >= min && Number(text) <= 20, message)
    .transform(Number)

const rideFormSchema = z.object({
  origin: z.string().trim().min(2, 'Escribí de dónde sale.').max(80, 'El origen puede tener hasta 80 caracteres.'),
  destination: z.string().trim().min(2, 'Escribí a dónde va.').max(80, 'El destino puede tener hasta 80 caracteres.'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Elegí la hora de salida.'),
  dates: z.array(z.string()).min(1, 'Elegí al menos una fecha.'),
  totalSeats: seatsField(1, 'Los lugares van de 1 a 20.'),
  price: priceField,
  meetingPoint: optionalText(120, 'El punto de encuentro puede tener hasta 120 caracteres.'),
  notes: optionalText(300, 'Las notas pueden tener hasta 300 caracteres.'),
})

/** One ride per chosen date (spec 8.4), each one leaving at the same local time. */
export function sharedRideSchema({ timeZone, now, allowedDates }: PublishContext): z.ZodType<NewSharedRide[]> {
  return rideFormSchema.transform((raw, ctx) => {
    const dates = [...new Set(raw.dates)].sort()
    if (dates.some((date) => !allowedDates.includes(date))) {
      ctx.addIssue({ code: 'custom', path: ['dates'], message: 'Elegí fechas de las próximas dos semanas.' })
      return z.NEVER
    }
    const minutes = minutesFromTime(raw.time)
    const departures = dates.map((date) => instantFromLocal(date, minutes, timeZone))
    if (departures.some((departsAt) => departsAt.getTime() <= now.getTime())) {
      ctx.addIssue({ code: 'custom', path: ['time'], message: 'Esa salida ya pasó. Cambiá la hora o sacá la fecha de hoy.' })
      return z.NEVER
    }
    return departures.map((departsAt) => ({
      origin: raw.origin,
      destination: raw.destination,
      departsAt: departsAt.toISOString(),
      totalSeats: raw.totalSeats,
      pricePerPerson: raw.price,
      meetingPoint: raw.meetingPoint,
      notes: raw.notes,
    }))
  })
}

/** Publish form fields: origin, destination, time, dates (one checkbox per date), totalSeats, price, meetingPoint, notes. */
export function readSharedRideForm(form: FormData, context: PublishContext) {
  return sharedRideSchema(context).safeParse({
    origin: formText(form, 'origin'),
    destination: formText(form, 'destination'),
    time: formText(form, 'time'),
    dates: formTexts(form, 'dates'),
    totalSeats: formText(form, 'totalSeats'),
    price: formText(form, 'price'),
    meetingPoint: formText(form, 'meetingPoint'),
    notes: formText(form, 'notes'),
  })
}

const seatsSchema = z.object({
  rideId: z.uuid('Viaje inválido.'),
  availableSeats: seatsField(0, 'Los lugares libres van de 0 a 20.'),
})

/** Seats stepper: rideId and the new number of available seats. */
export function readSeatsForm(form: FormData) {
  return seatsSchema.safeParse({ rideId: formText(form, 'rideId'), availableSeats: formText(form, 'availableSeats') })
}

const rideIdSchema = z.object({ rideId: z.uuid('Viaje inválido.') })

export function readRideIdForm(form: FormData) {
  return rideIdSchema.safeParse({ rideId: formText(form, 'rideId') })
}
```

```bash
pnpm test
```

Expected: `Tests  340 passed (340)`.

- [ ] **Step 4: Read the own rides**

Append to `src/lib/data/panel.ts`:

```ts
export type OwnSharedRide = {
  id: string
  origin: string
  destination: string
  departsAt: string
  totalSeats: number
  availableSeats: number
  pricePerPerson: number
  meetingPoint: string | null
  notes: string | null
  status: 'published' | 'cancelled'
}

/** The driver's rides that leave after `from` (ISO), both published and cancelled, from the nearest. */
export async function listOwnSharedRides(driverId: string, from: string): Promise<OwnSharedRide[]> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('shared_rides')
    .select('id, origin, destination, departs_at, total_seats, available_seats, price_per_person, meeting_point, notes, status')
    .eq('driver_id', driverId)
    .gt('departs_at', from)
    .order('departs_at')
    .limit(200)
  if (error) throw new Error(`Could not read the own shared rides: ${error.message}`)
  return data.map((row) => ({
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    departsAt: row.departs_at,
    totalSeats: row.total_seats,
    availableSeats: row.available_seats,
    pricePerPerson: row.price_per_person,
    meetingPoint: row.meeting_point,
    notes: row.notes,
    status: row.status,
  }))
}
```

- [ ] **Step 5: The actions**

Create `src/app/panel/viajes/actions.ts`:

```ts
'use server'

import { invalidateSharedRides } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { driverForAction } from '@/lib/auth/driver'
import { publishDates } from '@/lib/domain/shared-rides'
import { localParts, toIsoDate } from '@/lib/domain/time-zone'
import { readRideIdForm, readSeatsForm, readSharedRideForm } from '@/lib/validation/shared-ride'

const NOT_FOUND = 'No encontramos ese viaje entre los tuyos. Recargá la página.'

/** One row per chosen date (spec 8.4), with every seat available. */
export async function publishRides(
  _previous: ActionResult<{ ids: string[] }> | null,
  form: FormData,
): Promise<ActionResult<{ ids: string[] }>> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const { supabase, driverId, town } = context

  const now = new Date()
  const today = toIsoDate(localParts(now, town.config.timeZone))
  const parsed = readSharedRideForm(form, { timeZone: town.config.timeZone, now, allowedDates: publishDates(today) })
  if (!parsed.success) return failureFromZod(parsed.error)

  const { data, error } = await supabase
    .from('shared_rides')
    .insert(
      parsed.data.map((ride) => ({
        town_id: town.id,
        driver_id: driverId,
        origin: ride.origin,
        destination: ride.destination,
        departs_at: ride.departsAt,
        total_seats: ride.totalSeats,
        available_seats: ride.totalSeats,
        price_per_person: ride.pricePerPerson,
        meeting_point: ride.meetingPoint,
        notes: ride.notes,
      })),
    )
    .select('id')
  if (error) return failureFromPostgres(error)

  invalidateSharedRides(town.id)
  return success({ ids: data.map((row) => row.id) })
}

/** The driver adjusts the available seats by hand (spec 8.4). 0 shows "Completo". */
export async function updateSeats(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const parsed = readSeatsForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { supabase, driverId, town } = context
  const { data, error } = await supabase
    .from('shared_rides')
    .update({ available_seats: parsed.data.availableSeats })
    .eq('id', parsed.data.rideId)
    .eq('driver_id', driverId)
    .eq('status', 'published')
    .select('id')
  if (error) {
    if (error.code === '23514') return failure('invalid', 'No puede haber más lugares libres que lugares en total.')
    return failureFromPostgres(error)
  }
  if (data.length === 0) return failure('not-found', NOT_FOUND)

  invalidateSharedRides(town.id)
  return success(undefined)
}

/** Cancelled rides disappear from the public site (spec 8.4: published and upcoming only). */
export async function cancelRide(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const parsed = readRideIdForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { supabase, driverId, town } = context
  const { data, error } = await supabase
    .from('shared_rides')
    .update({ status: 'cancelled' })
    .eq('id', parsed.data.rideId)
    .eq('driver_id', driverId)
    .eq('status', 'published')
    .select('id')
  if (error) return failureFromPostgres(error)
  if (data.length === 0) return failure('not-found', NOT_FOUND)

  invalidateSharedRides(town.id)
  return success(undefined)
}
```

Updates filter by `driver_id` as well as by `id` (the client sends only the ride id; ownership comes from the session) and use `.select('id')` to tell "not yours or already cancelled" (`not-found`) from success.

- [ ] **Step 6: The page and its components**

Create `src/app/panel/viajes/publish-form.tsx`:

```tsx
'use client'

import { Field, TextAreaField } from '@/components/forms/field'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import { publishRides } from './actions'

export type RideDefaults = {
  origin: string
  destination: string
  time: string
  totalSeats: string
  price: string
  meetingPoint: string
  notes: string
}

/** `dates` come from the server (today and the next 13 days, in the town's time zone). */
export function PublishForm({ dates, defaults }: { dates: { value: string; label: string }[]; defaults: RideDefaults }) {
  const { result, version, onSubmit, pending } = useFormAction(publishRides)
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  const published = result?.ok ? result.data.ids.length : 0
  return (
    <>
      <form key={version} onSubmit={onSubmit} method="post" className="flex flex-col gap-4">
        <Field label="Sale de" name="origin" defaultValue={defaults.origin} required maxLength={80} error={errors.origin} />
        <Field label="Va a" name="destination" defaultValue={defaults.destination} required maxLength={80} error={errors.destination} />
        <Field label="Hora de salida" name="time" type="time" defaultValue={defaults.time} required error={errors.time} />

        <fieldset aria-describedby={errors.dates ? 'dates-error' : undefined}>
          <legend className="mb-2 text-sm font-medium">Fechas</legend>
          <p className="mb-2 text-sm opacity-80">Elegí una o varias: se publica un viaje por fecha.</p>
          <ul className="grid grid-cols-1 gap-1">
            {dates.map((date) => (
              <li key={date.value}>
                <label className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" name="dates" value={date.value} className="size-5" />
                  {date.label}
                </label>
              </li>
            ))}
          </ul>
          {errors.dates ? (
            <p id="dates-error" className="text-sm font-medium text-red-700">
              {errors.dates}
            </p>
          ) : null}
        </fieldset>

        <Field
          label="Lugares"
          name="totalSeats"
          type="number"
          inputMode="numeric"
          min={1}
          max={20}
          defaultValue={defaults.totalSeats}
          required
          error={errors.totalSeats}
        />
        <Field
          label="Precio por persona"
          name="price"
          inputMode="numeric"
          defaultValue={defaults.price}
          required
          error={errors.price}
        />
        <Field
          label="Punto de encuentro (opcional)"
          name="meetingPoint"
          defaultValue={defaults.meetingPoint}
          maxLength={120}
          error={errors.meetingPoint}
        />
        <TextAreaField label="Notas (opcional)" name="notes" defaultValue={defaults.notes} maxLength={300} rows={2} error={errors.notes} />
        <SubmitButton pending={pending} pendingLabel="Publicando…">
          Publicar
        </SubmitButton>
      </form>
      {published > 0 ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-900">
          {published === 1 ? 'Publicamos 1 viaje.' : `Publicamos ${published} viajes.`}
        </p>
      ) : result && !result.ok ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-900">
          {result.error.message}
        </p>
      ) : null}
    </>
  )
}
```

Create `src/app/panel/viajes/ride-controls.tsx`:

```tsx
'use client'

import { useActionState, useOptimistic, useRef } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import type { ActionResult } from '@/lib/actions/result'
import { cancelRide, updateSeats } from './actions'

const STEP = 'flex size-11 items-center justify-center rounded-full border border-accent text-xl text-accent disabled:opacity-40'

/** Seats stepper (optimistic) and cancellation with confirmation in a native <dialog> (spec 10.1). */
export function RideControls({
  rideId,
  availableSeats,
  totalSeats,
  summary,
}: {
  rideId: string
  availableSeats: number
  totalSeats: number
  /** "a Rosario del lunes 30 de noviembre a las 07:00", for the confirmation. */
  summary: string
}) {
  const [seats, setSeats] = useOptimistic(availableSeats)
  const [seatsResult, seatsAction, seatsPending] = useActionState(async (previous: ActionResult | null, form: FormData) => {
    const value = Number(form.get('availableSeats'))
    if (Number.isInteger(value)) setSeats(value)
    return updateSeats(previous, form)
  }, null)
  const [cancelResult, cancelAction] = useActionState(cancelRide, null)
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = `cancel-${rideId}`

  return (
    <div className="flex flex-col gap-3">
      <form action={seatsAction} className="flex items-center gap-3">
        <input type="hidden" name="rideId" value={rideId} />
        <button
          type="submit"
          name="availableSeats"
          value={seats - 1}
          disabled={seats <= 0 || seatsPending}
          aria-label="Quitar un lugar libre"
          className={STEP}
        >
          −
        </button>
        <output aria-live="polite" className="flex-1 text-center">
          {seats} de {totalSeats} lugares libres
        </output>
        <button
          type="submit"
          name="availableSeats"
          value={seats + 1}
          disabled={seats >= totalSeats || seatsPending}
          aria-label="Sumar un lugar libre"
          className={STEP}
        >
          +
        </button>
      </form>
      <ResultNotice result={seatsResult} />

      <button type="button" onClick={() => dialog.current?.showModal()} className="h-11 rounded-lg border border-black/15 px-4">
        Cancelar viaje
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} className="m-auto max-w-sm rounded-2xl p-6 backdrop:bg-black/40">
        <h3 id={titleId} className="text-lg font-semibold">
          ¿Cancelar el viaje {summary}?
        </h3>
        <p className="mt-2 text-sm">Deja de aparecer en el sitio. Si alguien ya reservó, avisale por WhatsApp.</p>
        <form action={cancelAction} className="mt-4 flex flex-col gap-2">
          <input type="hidden" name="rideId" value={rideId} />
          <SubmitButton pendingLabel="Cancelando…">Sí, cancelar viaje</SubmitButton>
          <button type="button" onClick={() => dialog.current?.close()} className="h-11 rounded-lg px-4 underline">
            Volver
          </button>
        </form>
        <ResultNotice result={cancelResult} />
      </dialog>
    </div>
  )
}
```

Create `src/app/panel/viajes/own-ride-card.tsx`:

```tsx
import Link from 'next/link'
import type { OwnSharedRide } from '@/lib/data/panel'
import { capitalize, formatPrice, longDate, shortTime } from '@/lib/domain/format'
import { RideControls } from './ride-controls'

/** A ride of the driver. Upcoming published rides can change seats or be cancelled; any ride can be duplicated. */
export function OwnRideCard({
  ride,
  timeZone,
  editable,
}: {
  ride: OwnSharedRide
  timeZone: string
  /** false for past rides and for a suspended driver. */
  editable: boolean
}) {
  const departs = new Date(ride.departsAt)
  const when = `${longDate(departs, timeZone)} a las ${shortTime(departs, timeZone)}`
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <h3 className="font-semibold">
        {ride.origin}
        <span aria-hidden="true"> → </span>
        <span className="sr-only"> a </span>
        {ride.destination}
      </h3>
      <p className="text-sm">
        {capitalize(when)} · {formatPrice(ride.pricePerPerson)} por persona
      </p>
      {ride.status === 'cancelled' ? <p className="text-sm font-semibold">Cancelado</p> : null}
      {editable && ride.status === 'published' ? (
        <RideControls
          rideId={ride.id}
          availableSeats={ride.availableSeats}
          totalSeats={ride.totalSeats}
          summary={`a ${ride.destination} del ${when}`}
        />
      ) : null}
      <Link href={`/panel/viajes?duplicar=${ride.id}#publicar`} className="text-sm underline">
        Duplicar<span className="sr-only"> el viaje a {ride.destination} del {when}</span>
      </Link>
    </article>
  )
}
```

Create `src/app/panel/viajes/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Skeleton } from '@/components/skeleton'
import { requireDriver } from '@/lib/auth/driver'
import { listOwnSharedRides, type OwnSharedRide } from '@/lib/data/panel'
import { priceInputText, shortTime } from '@/lib/domain/format'
import { publishDateLabel, publishDates } from '@/lib/domain/shared-rides'
import { localParts, toIsoDate } from '@/lib/domain/time-zone'
import { serverNow } from '@/lib/time'
import { OwnRideCard } from './own-ride-card'
import { PublishForm, type RideDefaults } from './publish-form'

export const metadata: Metadata = { title: 'Viajes' }

/** Past rides stay listed for a while, to duplicate them. */
const RECENT_DAYS = 14
const DAY_MS = 86_400_000

type Props = PageProps<'/panel/viajes'>

export default function PanelRidesPage({ searchParams }: Props) {
  return (
    <div className="flex flex-col gap-6 py-4">
      <h1 className="text-2xl font-semibold">Mis viajes compartidos</h1>
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <Rides searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

function defaultsFrom(ride: OwnSharedRide | undefined, origin: string, seats: number | null, timeZone: string): RideDefaults {
  if (!ride) {
    return { origin, destination: '', time: '', totalSeats: seats ? String(seats) : '4', price: '', meetingPoint: '', notes: '' }
  }
  return {
    origin: ride.origin,
    destination: ride.destination,
    time: shortTime(new Date(ride.departsAt), timeZone),
    totalSeats: String(ride.totalSeats),
    price: priceInputText(ride.pricePerPerson),
    meetingPoint: ride.meetingPoint ?? '',
    notes: ride.notes ?? '',
  }
}

async function Rides({ searchParams }: Pick<Props, 'searchParams'>) {
  const [{ driver }, search, now] = await Promise.all([requireDriver('/panel/viajes'), searchParams, serverNow()])
  const { timeZone } = driver.town.config
  const today = toIsoDate(localParts(now, timeZone))
  const rides = await listOwnSharedRides(driver.id, new Date(now.getTime() - RECENT_DAYS * DAY_MS).toISOString())
  const upcoming = rides.filter((ride) => Date.parse(ride.departsAt) > now.getTime())
  const past = rides.filter((ride) => Date.parse(ride.departsAt) <= now.getTime()).reverse()
  const source = typeof search.duplicar === 'string' ? rides.find((ride) => ride.id === search.duplicar) : undefined
  const editable = driver.status !== 'suspended'

  return (
    <>
      <section id="publicar" aria-labelledby="publish-title" className="flex flex-col gap-4">
        <h2 id="publish-title" className="text-lg font-semibold">
          {source ? 'Duplicar un viaje' : 'Publicar un viaje'}
        </h2>
        {editable ? (
          <PublishForm
            key={source?.id ?? 'new'}
            dates={publishDates(today).map((date) => ({ value: date, label: publishDateLabel(date, today, timeZone) }))}
            defaults={defaultsFrom(source, driver.town.name, driver.vehicle.seats, timeZone)}
          />
        ) : (
          <p>Con la cuenta suspendida no podés publicar viajes.</p>
        )}
      </section>

      <section aria-labelledby="upcoming-title" className="flex flex-col gap-3">
        <h2 id="upcoming-title" className="text-lg font-semibold">
          Próximos
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState title="No tenés viajes por salir" />
        ) : (
          <ul className="flex flex-col gap-3">
            {upcoming.map((ride) => (
              <li key={ride.id}>
                <OwnRideCard ride={ride} timeZone={timeZone} editable={editable} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 ? (
        <section aria-labelledby="past-title" className="flex flex-col gap-3">
          <h2 id="past-title" className="text-lg font-semibold">
            Anteriores
          </h2>
          <ul className="flex flex-col gap-3">
            {past.map((ride) => (
              <li key={ride.id}>
                <OwnRideCard ride={ride} timeZone={timeZone} editable={false} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}
```

- [ ] **Step 7: E2E (they run in CI after the push)**

Append to `e2e/driver-dashboard.spec.ts`:

```ts
test('a shared ride is published, adjusted, duplicated and cancelled', async ({ page }) => {
  const destination = `Cañada de Gómez (prueba ${Date.now().toString(36)})`
  await page.goto('/panel/viajes')
  await page.getByLabel('Va a', { exact: true }).fill(destination)
  await page.getByLabel('Hora de salida').fill('21:00')
  await page.getByRole('checkbox', { name: /^Mañana, / }).check()
  await page.getByLabel('Lugares', { exact: true }).fill('3')
  await page.getByLabel('Precio por persona').fill('9.000')
  await page.getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText('Publicamos 1 viaje.')).toBeVisible()

  const card = page.getByRole('article').filter({ hasText: destination })
  await expect(card).toHaveCount(1)
  await card.getByRole('button', { name: 'Quitar un lugar libre' }).click()
  await expect(card.locator('output')).toHaveText('2 de 3 lugares libres')

  await page.goto('/totoras/viajes')
  const publicCard = page.getByRole('article').filter({ hasText: destination })
  await expect(publicCard).toContainText('Ana Pérez')
  await expect(publicCard).toContainText('2 lugares libres')

  await page.goto('/panel/viajes')
  await card.getByRole('link', { name: /^Duplicar/ }).click()
  await expect(page.getByRole('heading', { name: 'Duplicar un viaje' })).toBeVisible()
  await expect(page.getByLabel('Va a', { exact: true })).toHaveValue(destination)

  await card.getByRole('button', { name: 'Cancelar viaje' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sí, cancelar viaje' }).click()
  await expect(card).toContainText('Cancelado')

  await page.goto('/totoras/viajes')
  await expect(page.getByRole('article').filter({ hasText: destination })).toHaveCount(0)
})
```

The ride leaves tomorrow at 21:00, after the seed's first ride (Bruno, tomorrow 07:00): `public-site.spec.ts` keeps finding Bruno's ride first in `/totoras/viajes`, and the home page still shows 3 rides.

- [ ] **Step 8: Verify and commit**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
git add src/lib/domain/shared-rides.ts src/lib/domain/shared-rides.test.ts src/lib/validation/shared-ride.ts src/lib/validation/shared-ride.test.ts src/lib/data/panel.ts src/app/panel/viajes e2e/driver-dashboard.spec.ts
git commit -m "feat(panel): let drivers publish, duplicate and cancel shared rides

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Expected: `Tests  340 passed (340)`; no lint or type errors; the build lists `◐ /panel/viajes`.

---

### Task 14: Own duty shifts

`/panel/guardias` (spec 6): the driver's duty shifts for the next two months, with the current one marked.

> **As built (2026-11-29):** every upcoming shift of the 62-day range is listed (the limit is the number of shifts, not 62); the `<ol>` is labelled by the "Mis guardias" heading, which the E2E uses instead of the first `listitem` of the page (the bottom navigation has list items too); a link "Ver las guardias de todo el pueblo" goes to `/<town>/guardias`. The E2E is in its own file, `e2e/panel-duty-shifts.spec.ts`.

**Files:**
- Create: `src/app/panel/guardias/page.tsx`
- Modify: `e2e/driver-dashboard.spec.ts`

**Interfaces:**
- Consumes: `requireDriver`, `getDutyShifts` (plan 2; it includes hidden drivers and excludes suspended ones), `upcomingDutyShifts`, `periodLabel`, `currentShift`, `addDays`, `localParts`, `toIsoDate`, `longDate`, `shortTime`, `capitalize`, `serverNow`, `EmptyState`, `Skeleton`.
- Produces: the route `/panel/guardias`.

- [ ] **Step 1: The page**

Create `src/app/panel/guardias/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Skeleton } from '@/components/skeleton'
import { requireDriver } from '@/lib/auth/driver'
import { getDutyShifts } from '@/lib/data/duty-shifts'
import { periodLabel, upcomingDutyShifts } from '@/lib/domain/duty-shifts'
import { capitalize, longDate, shortTime } from '@/lib/domain/format'
import { currentShift } from '@/lib/domain/shifts'
import { addDays, localParts, toIsoDate } from '@/lib/domain/time-zone'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Guardias' }

export default function PanelDutyShiftsPage() {
  return (
    <div className="flex flex-col gap-4 py-4">
      <h1 className="text-2xl font-semibold">Mis guardias</h1>
      <p className="text-sm opacity-80">Las carga la administración. Si ves un error, avisale.</p>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <DutyShifts />
      </Suspense>
    </div>
  )
}

async function DutyShifts() {
  const [{ driver }, now] = await Promise.all([requireDriver('/panel/guardias'), serverNow()])
  const { town } = driver
  const { timeZone } = town.config
  // From yesterday (last night's shift may still be running), 62 days at most (limit of public_duty_shifts).
  const from = addDays(toIsoDate(localParts(now, timeZone)), -1)
  const shifts = await getDutyShifts({ id: town.id, slug: town.slug }, from, addDays(from, 62))
  const mine = upcomingDutyShifts(shifts, driver.id, now, town.config, 62)
  const current = currentShift(now, town.config)

  if (mine.length === 0) return <EmptyState title="No tenés guardias cargadas en los próximos dos meses" />

  return (
    <ol className="flex flex-col gap-2">
      {mine.map((shift) => {
        const isCurrent = shift.date === current.date && shift.period === current.period
        return (
          <li
            key={`${shift.date}-${shift.period}`}
            aria-current={isCurrent ? 'true' : undefined}
            className="rounded-xl border border-black/10 px-4 py-3 aria-[current=true]:border-accent aria-[current=true]:bg-accent/10"
          >
            <p className="font-medium">
              {capitalize(longDate(new Date(shift.start), timeZone))}
              {isCurrent ? <span className="ml-2 rounded bg-accent px-1.5 text-sm text-white">Ahora</span> : null}
            </p>
            <p className="text-sm opacity-80">
              Turno {periodLabel(shift.period).toLowerCase()}, de {shortTime(new Date(shift.start), timeZone)} a{' '}
              {shortTime(new Date(shift.end), timeZone)}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
```

The page is dynamic anyway (it reads the session), so it uses the request time (`serverNow()`) instead of the cached reference time of the public profile.

- [ ] **Step 2: E2E (they run in CI after the push)**

Append to `e2e/driver-dashboard.spec.ts`:

```ts
test('the dashboard lists her upcoming duty shifts', async ({ page }) => {
  await page.goto('/panel/guardias')
  await expect(page.getByRole('listitem').first()).toContainText(/Turno (día|noche), de \d{2}:\d{2} a \d{2}:\d{2}/)
})
```

- [ ] **Step 3: Verify and commit**

```bash
pnpm test && pnpm lint && pnpm typecheck
pnpm build
git add src/app/panel/guardias e2e/driver-dashboard.spec.ts
git commit -m "feat(panel): list the driver's upcoming duty shifts

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

Expected: `Tests  340 passed (340)`; no lint or type errors; the build lists `◐ /panel/guardias`.

---

### Task 15: Accessibility, glossary and final verification

**Files:**
- Modify: `e2e/accessibility.spec.ts`, `docs/glossary.md`

- [ ] **Step 1: axe on the new pages**

Replace `e2e/accessibility.spec.ts` with:

```ts
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { signIn } from './support/session'

const PATHS = [
  '/totoras',
  '/totoras/guardias',
  '/totoras/conductores',
  '/totoras/conductores/ana-perez',
  '/totoras/viajes',
  '/totoras/tarifas',
  '/totoras/conductores/no-existe',
  '/ingresar',
  '/reclamar/no-existe',
]

// The dashboard, signed in as Ana (seed). Read-only: nothing here changes her data.
const PANEL_PATHS = ['/panel', '/panel/perfil', '/panel/tarifas', '/panel/viajes', '/panel/guardias']

async function expectNoViolations(page: Page, path: string) {
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Wait for the dynamic holes to finish arriving: no skeleton left. Not 'networkidle': it hung in CI.
  await expect(page.locator('[data-skeleton]')).toHaveCount(0, { timeout: 15_000 })

  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)).toEqual([])
}

for (const path of PATHS) {
  test(`${path} has no detectable accessibility issues (WCAG 2.2 AA)`, async ({ page }) => {
    await expectNoViolations(page, path)
  })
}

for (const path of PANEL_PATHS) {
  test(`${path} (signed in) has no detectable accessibility issues (WCAG 2.2 AA)`, async ({ page }) => {
    await signIn(page, 'ana')
    await expectNoViolations(page, path)
  })
}
```

`/registro` is left out on purpose: what it shows depends on the state of `new@test.local`, which `onboarding.spec.ts` changes in parallel.

- [ ] **Step 2: Add plan 3's names to the glossary**

Append to `docs/glossary.md`:

```markdown
## Added in plan 3 (sign-in and driver dashboard)

New names, with no Spanish predecessor. UI copy and user-visible URLs stay in Spanish (`/ingresar`, `/registro`, `/reclamar/[token]`, `/panel/perfil`, `/panel/tarifas`, `/panel/viajes`, `/panel/guardias`, `?volver=`, `?duplicar=`); the email-link route handler `/auth/confirmar` is internal. *(Update 2026-11-29: the auth rows of this table are already in the glossary with their email + password names; append only the dashboard rows.)*

| Module | Exports |
|---|---|
| `src/lib/auth/session.ts` | `Role`, `User`, `currentUser`, `requireUser`, `requireAdmin`, `userFromClient` |
| `src/lib/auth/return-path.ts` | `SIGN_IN_PATH`, `RETURN_TO_COOKIE`, `RETURN_TO_COOKIE_PATH`, `safeReturnPath`, `signInPath`, `postSignInPath` |
| `src/lib/auth/origin.ts`, `destination.ts`, `actions.ts` | `requestOrigin`; `resolveDestination`; `signInWithGoogle`, `signOut` |
| `src/lib/auth/driver.ts` | `DriverStatus`, `OwnDriver`, `getOwnDriver`, `requireDriver`, `requireUnregisteredUser`, `canBeAvailable`, `DriverActionContext`, `driverForAction` |
| `src/lib/actions/result.ts` | `ErrorCode`, `ActionResult`, `ERROR_MESSAGES`, `success`, `failure`, `failureFromPostgres`, `fieldErrors`, `failureFromZod`, `isFailure` |
| `src/lib/actions/invalidate.ts` | `invalidateProfile`, `invalidateVisibility`, `invalidateAvailability`, `invalidateFares`, `invalidateSharedRides`, `invalidateDutyShifts`, `invalidateCatalogs` |
| `src/lib/actions/drivers.ts` | `insertDriverWithUniqueSlug`, `syncDriverServices`, `driverColumns` |
| `src/lib/validation/` | `driver.ts`: `DriverData`, `DRIVER_FORM_FIELDS`, `driverDataSchema`, `readDriverForm`; `form-data.ts`: `formText`, `formChecked`, `formTexts`; `price.ts`: `MAX_PRICE`, `parsePrice`, `priceField`, `optionalPriceField`, `optionalText`; `availability.ts`: `availabilityChoiceSchema`, `AvailabilityChoice`, `readAvailabilityForm`; `claim.ts`: `isInvitationToken`, `readClaimForm`; `fares.ts`: `OwnFare`, `SubmittedFare`, `readFaresForm`, `diffFares`; `fare-fields.ts`: `priceFieldName`, `noteFieldName`; `shared-ride.ts`: `NewSharedRide`, `PublishContext`, `sharedRideSchema`, `readSharedRideForm`, `readSeatsForm`, `readRideIdForm` |
| `src/lib/data/panel.ts` | `getOwnAvailability`, `OwnFareRow`, `listOwnFares`, `OwnSharedRide`, `listOwnSharedRides` |
| `src/lib/supabase/` | `cookies.ts`: `SESSION_COOKIE_OPTIONS`; `server.ts`: `ServerSupabaseClient` |
| `src/lib/domain/` | `photo.ts`: `PHOTO_SIZE`, `MAX_PHOTO_BYTES`, `MAX_ORIGINAL_PHOTO_BYTES`, `ORIGINAL_PHOTO_TYPES`, `UPLOAD_PHOTO_TYPES`, `UploadPhotoType`, `checkOriginalPhoto`, `isUploadPhotoType`, `checkUploadedPhoto`, `squareCrop`, `outputSide`, `photoPath`, `isOwnPhotoPath`; `slug.ts`: `slugCandidates`; `availability.ts`: `isAvailabilityOption`; `navigation.ts`: `PANEL_SECTIONS`, `PanelSection`, `activePanelSection`; `shared-rides.ts`: `PUBLISH_WINDOW_DAYS`, `publishDates`, `publishDateLabel`; `format.ts`: `priceInputText` |
| `src/lib/browser/resize-photo.ts` | `resizePhoto` |
| `src/components/forms/` | `Field`, `TextAreaField`, `SubmitButton`, `ResultNotice`, `useFormAction`, `DriverFields`, `DriverFieldValues`, `EMPTY_DRIVER_FIELDS` |
| `src/components/` | `auth-page.tsx`: `AuthPage`; `google-sign-in.tsx`: `GoogleSignIn` |
| Database | trigger `availabilities_limit_window`, function `private.limit_availability_window()` |
| Scripts and E2E | `scripts/e2e-fixtures.mjs` (`reset-user`, `invite`), `scripts/lib/fixtures.mjs` (`parseFixtureArgs`), `e2e/support/session.ts` (`TestUser`, `signIn`), `e2e/support/fixtures.ts` (`resetTestUser`, `createInvitation`) |
| Environment and cookies | `E2E_PASSWORD` (`.env.db` and CI, development only); session cookie `sb-<ref>-auth-token` (httpOnly); `rumbo-return-to` (return path through OAuth) |
```

- [ ] **Step 3: Full verification**

```bash
cd /Users/tonchi/Desktop/Projects/transporte
pnpm lint && pnpm typecheck && pnpm test
pnpm db:test && pnpm db:advisors
pnpm build
pnpm start --port 3100 &
until curl -s -o /dev/null http://localhost:3100/totoras; do sleep 1; done
# Not "path": in zsh it is tied to $PATH.
for route in /registro /panel /panel/perfil /panel/tarifas /panel/viajes /panel/guardias; do
  encoded=$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$route")
  printf '%s ' "$route"; curl -s "http://localhost:3100$route" | grep -c "ingresar?volver=$encoded"
done
curl -s -D - -o /dev/null http://localhost:3100/totoras | grep -ci '^set-cookie'
pkill -f 'next start --port 3100'
git status --short
```

Expected:
- No lint or type errors; `Tests  340 passed (340)`; `131 tests passed, 0 file(s) with failures.`; no unexpected advisor findings.
- The build route table: `/totoras/conductores/ana-perez` and `/totoras/tarifas` still `○` (static); `/ingresar`, `/registro`, `/panel/*` and `/reclamar/[token]` are `◐`; `/auth/callback` is `ƒ`; `ƒ Proxy (Middleware)`.
- Every protected path prints a count of 1 or more (without a session it redirects to `/ingresar?volver=<that path>`); the public page prints `0` cookies.
- `git status` clean except for whatever the user has not committed.

After the push, `gh pr checks --watch`: the `e2e` job runs **43** tests (smoke 3, public site 9, realtime 2, installable 2, axe 14, auth 6, dashboard 5, onboarding 2) and all pass. Then mark the PR ready for review (`gh pr ready`) only if the user asks.

- [ ] **Step 4: Commit**

```bash
git add e2e/accessibility.spec.ts docs/glossary.md
git commit -m "test(e2e): check the dashboard pages with axe and document plan 3 names

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push
gh pr checks --watch
```

---

## Spec coverage

| Spec | Requirement | Task |
|---|---|---|
| 5 | httpOnly, Secure, SameSite cookies; proxy only refreshes; authorization in every page and action | 4, 8 |
| 5 | Each mutation invalidates only its tags | 2, 8–13 |
| 6 | `/ingresar`, `/registro`, `/reclamar/[token]`, `/panel`, `/panel/perfil`, `/panel/tarifas`, `/panel/viajes`, `/panel/guardias` | 5, 8–14 |
| 6 | Redirect by case after sign-in | 4, update before task 5 |
| 8.2 | 1 h, 2 h, 4 h, until the shift change, 12 h maximum, "Ya no estoy disponible" deletes the row | 1, 8 |
| 8.4 | Several dates, duplicate, seats by hand, cancel | 13 |
| 8.5 | Consent at signup and at claim; hidden until approved | 9, 10 |
| 8.6 | E.164 phones, "¿Es celular?" (yes by default), WhatsApp always mobile | 3, 9, 11 |
| 9.1 | Email + password (sign-in, account, recovery, email links); E2E test users | Update before task 5, 7 |
| 9.3 | Claim with preview, consent, attempt limit | 10 |
| 9.4 | Flows A (invitation) and B (self-registration) | 9, 10 |
| 10.1 | `useActionState`, `useOptimistic`, native `<dialog>` | 8, 11, 13 |
| 11 | Typed results, Spanish messages, optimistic rollback, `error.tsx` for `/panel`, empty states | 2, 8–14 |
| 12 | Photo type and size, ~512 px WebP in the browser; static CSP (`form-action 'self'`) | 11, update before task 5 |
| 13 | Vitest for pure logic, pgTAP for the DB change, E2E: availability on the public site, publishing a ride, invitation flow; axe | 1–15 |

## Proposed contract changes

All additive: nothing the contract defines changes shape. Items 1 to 3 were **proposed by plan 4 and are accepted here** exactly as plan 4 consumes them; the rest are plan 3 additions plan 4 can use once plan 3 is merged.

1. **Accepted (plan 4):** form component files and props in `src/components/forms/`:
   - `field.tsx`: `Field(props: React.ComponentProps<'input'> & { label: string; name: string; error?: string; hint?: string })`: a `<label>` and an `<input>` with its own `useId()`, every other prop forwarded to the input, hint and error linked with `aria-describedby` (`aria-invalid` on error). Plan 3 also exports `TextAreaField`, the same for a `<textarea>`.
   - `submit-button.tsx`: `SubmitButton(props: React.ComponentProps<'button'> & { pendingLabel?: string })`: always `type="submit"`, disabled while `useFormStatus().pending` or when `disabled` is passed, `pendingLabel` while pending, and a passed `className` replaces the default classes. Plan 3 adds an optional `pending?: boolean` for forms that submit from `onSubmit`.
   - `result-notice.tsx`: `ResultNotice({ result, success }: { result: ActionResult<unknown> | null; success?: string })`: nothing for `null`, `success` in `role="status"` when `ok` (nothing without a `success` text), `error.message` in `role="alert"` when it failed.
2. **Accepted (plan 4):** `src/lib/validation/driver.ts` exports `DRIVER_FORM_FIELDS` (`name`, `phone`, `phoneIsMobile`, `whatsapp`, `bio`, `vehicleMake`, `vehicleModel`, `vehicleColor`, `vehicleSeats`, `services`); `readDriverForm` reads exactly those names and `failureFromZod` keys `fields` by them. Empty optional fields become `null`, and `DriverData.whatsapp` is `null` when it equals the phone.
3. **Accepted (plan 4):** a shared `signOut()` Server Action in `src/lib/auth/actions.ts` (`scope: 'local'`, then `redirect('/')`). Plan 4 uses it in the admin header instead of `signOutAdmin`. *(Update 2026-11-29: there is no `signInWithGoogle`; the sign-in actions live next to their pages.)*
4. **Section 1:** `src/lib/auth/session.ts` also exports `userFromClient(supabase: ServerSupabaseClient): Promise<User | null>`, so a Server Action verifies the user with the same client it writes with (one token refresh per request). `src/lib/supabase/server.ts` exports `type ServerSupabaseClient`.
5. **Section 1:** session cookies are httpOnly (spec 5). Consequence for plan 4: the browser Supabase client never has a session; every admin read and write goes through Server Components or Server Actions.
6. **Section 2:** `src/lib/actions/result.ts` also exports `ERROR_MESSAGES`, `fieldErrors(error)` and `isFailure(value)`.
7. **Section 3:** shared driver writes in `src/lib/actions/drivers.ts`: `insertDriverWithUniqueSlug(supabase, row)` (server-generated slug, retries on conflict), `syncDriverServices(supabase, driverId, slugs)` and `driverColumns(data)`. `src/components/forms/` also has `DriverFields`, `EMPTY_DRIVER_FIELDS`, `type DriverFieldValues` and `useFormAction(action)` (plan 4 has its own `useFormAction` in `src/components/admin/`; both can be merged later).
8. **Section 5:** `src/lib/auth/return-path.ts` exports `signInPath`, `safeReturnPath` and `postSignInPath`.
9. **Section 6:** the seed also creates the fake driver `julian-rios` (hidden, unclaimed) and the user ids are fixed (`…00a1` admin, `…00a2` ana, `…00a3` new). `scripts/e2e-fixtures.mjs` and `e2e/support/fixtures.ts` (`resetTestUser`, `createInvitation`) exist for onboarding fixtures. `e2e/support/session.ts` also exports `type TestUser`.
10. **Section 5:** an admin who opens `/panel`, any `/panel/*` page or `/registro` is redirected to `/admin/conductores` (`ADMIN_HOME_PATH`), and the admin session cannot claim an invitation or self-register (user decision, 2026-11-29). `src/lib/auth/return-path.ts` also exports `PANEL_PATH`, `ADMIN_HOME_PATH` and `signUpPath(returnTo)`; `/crear-cuenta` accepts `?volver=` like `/ingresar`.

## Notes for plan 5

Plan 5 (already written) asks about several plan 3 details; these are the answers:
- **Update (2026-11-29):** the two Google items and the production Auth item below are obsolete. Production Auth is email + password (email provider on, confirmations on, at least 10 characters with letters and digits) with a **custom SMTP decision pending**; there is no Google OAuth client. The email links come back to `/auth/confirmar`, so production allows `https://<domain>/auth/confirmar**` (it carries `?next=`), and CSP `form-action` stays `'self'`.
- *(Obsolete)* **Redirect URL:** `signInWithOAuth` always uses `redirectTo: <origin>/auth/callback`, with no query string (the return path travels in the `rumbo-return-to` cookie). Production can use the exact `https://rumbo.vercel.app/auth/callback`.
- *(Obsolete)* **CSP `form-action`:** plan 3 already widens it to `'self' <supabase origin> https://accounts.google.com` (task 5, with its test), so plan 5's conditional `fix(security)` step is already done.
- **`E2E_PASSWORD` in traces:** `signIn()` signs in from Node with `@supabase/ssr` and only hands cookies to the browser; the password is never typed into a page, so Playwright traces do not contain it (the session cookies do, for a fake user of the development project).
- *(Obsolete)* Production Auth: a separate Google OAuth client, the Google provider on, the **email provider off**, Site URL and the exact redirect URL. Add the Vercel preview pattern `https://*-<account-slug>.vercel.app/**` to the development project's allow list.
- Bundle size: `src/lib/env.ts` validates with Zod and `createBrowserSupabaseClient()` imports it, so the public pages already ship a ~30 KB gzip chunk with Zod (measured on the plan 3 prototype build). Worth checking against the 150 KB budget.

## Notes for plan 4

- **Authorization:** every admin page calls `requireAdmin('/admin/…')` inside `<Suspense>`. Every admin Server Action creates one `createServerSupabaseClient()`, calls `userFromClient(supabase)` and returns `failure('forbidden', …)` unless `role === 'admin'`. The proxy already covers `/admin/:path*`, and admins already land on `/admin/conductores` after sign-in.
- **Reuse:** `readDriverForm` with `DRIVER_FORM_FIELDS` (or `DriverFields`) for "add driver"; `insertDriverWithUniqueSlug(supabase, { ...driverColumns(data), town_id, status: 'active', visible: false, source: 'admin' })` (the admin sees every slug, so the first candidate usually works; the protect trigger does not touch admin inserts); `syncDriverServices`; `Field`, `TextAreaField`, `SubmitButton`, `ResultNotice` with the props agreed above; `signOut` for the admin header; `StatusNotice` texts as a reference for the status labels.
- **Invitations:** `create_invitation(p_driver_id)` returns the token once; the link is `/reclamar/<token>` (the page exists). Plan 3's claim invalidates with `invalidateVisibility`; approval, suspension and visibility changes in plan 4 should do the same.
- **Shared E2E data:** plan 3's specs toggle Ana's availability, change her bio, photo and "Cañada de Gómez" fare, publish and cancel rides named "Cañada de Gómez (prueba …)", register "Nora Núñez" with `new@test.local` and claim `julian-rios`. Plan 4's E2E must not suspend, hide or rename `ana-perez`, nor touch `julian-rios` or `new@test.local`. If plan 4 needs to test an invitation end to end, add a fourth test user (contract change) instead of reusing `new@test.local`.
- The 12-hour availability trigger also applies to admin writes.
- The dashboard's `<dialog>` confirmation (`ride-controls.tsx`) is a pattern the admin can copy for destructive actions (suspend, delete a destination).

## Open questions for the user

1. **Photo size:** the spec says "max. 2 MB". This plan applies it to the uploaded (resized) photo and accepts originals up to 20 MB, because phone photos usually weigh 3 to 8 MB and are shrunk to ~100 KB before uploading. Is that the intended reading?
2. *(Obsolete: no Google.)* **Google Cloud:** you create the OAuth client and enable the provider (task 6). Do you want the agent to do the Supabase dashboard part after you share the client ID and secret through the dashboard itself (never through chat), or do you prefer to do it all?
3. **E2E secret:** OK to create the `E2E_PASSWORD` GitHub secret from `.env.db` (task 7, step 6)? CI already references it.
4. **Pending drivers:** they can already fill their profile, fares and rides while waiting for approval (nothing is public). Should the dashboard instead be read-only until approval?
5. **Registration town:** while there is only Totoras, `/registro` registers there without asking. OK until a second town exists?
6. *(Obsolete: `form-action` stays `'self'`.)* **CSP:** OK to widen `form-action` with the Supabase origin and `https://accounts.google.com` so a sign-in tapped before the page finishes loading still works?
7. **Sign-out scope:** "Salir" closes only the current device. Do you also want a "cerrar sesión en todos los dispositivos" option?
