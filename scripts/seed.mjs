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
