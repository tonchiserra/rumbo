// ONLY for the E2E tests: prepares the onboarding fixtures in the DEVELOPMENT database.
// Usage (from e2e/support/fixtures.ts):
//   node --env-file-if-exists=.env.db scripts/e2e-fixtures.mjs reset-user <user@test.local>
//     Undoes what a previous run left for that test user: a self-registered driver is deleted,
//     a claimed one goes back to unclaimed and hidden, and the claim attempts are cleared.
//   node --env-file-if-exists=.env.db scripts/e2e-fixtures.mjs clear-ride-requests <user@test.local>
//     Deletes that test user's ride requests (and their contacts), so a run starts without an open
//     request and below the limit of 6 requests an hour.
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

async function clearRideRequests(client, email) {
  const id = await userId(client, email)
  await client.query('delete from public.ride_requests where user_id = $1', [id])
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
  else if (command.name === 'clear-ride-requests') await clearRideRequests(client, command.email)
  else process.stdout.write(`${await invite(client, command.slug)}\n`)
  await client.query('commit')
} catch (error) {
  await client.query('rollback').catch(() => {})
  console.error(`Could not prepare the fixture: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
} finally {
  await client.end()
}
