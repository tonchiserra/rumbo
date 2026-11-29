// Reloads the FAKE data from supabase/seed.sql into the DEVELOPMENT database.
// The seed empties the data tables and inserts everything again in a single transaction.
import { readFileSync } from 'node:fs'
import { connectDev } from './lib/connection.mjs'

const sql = readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8')
const client = await connectDev()
try {
  await client.query(sql)
  const { rows } = await client.query(
    `select (select count(*) from public.drivers)::int as drivers,
            (select count(*) from public.duty_shifts)::int as duty_shifts,
            (select count(*) from public.availabilities)::int as availabilities`,
  )
  const [counts] = rows
  console.log(
    `Fake data loaded: ${counts.drivers} drivers, ${counts.duty_shifts} duty shifts, ${counts.availabilities} availabilities.`,
  )
} catch (error) {
  await client.query('rollback').catch(() => {})
  console.error(`Could not seed: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
} finally {
  await client.end()
}
