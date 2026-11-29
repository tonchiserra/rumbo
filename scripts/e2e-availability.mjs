// ONLY for the E2E tests: turns a fake driver's availability on or off in the DEVELOPMENT database.
// Usage: node --env-file-if-exists=.env.db scripts/e2e-availability.mjs <on|off> <slug>
import { connectDev } from './lib/connection.mjs'

const [action, slug] = process.argv.slice(2)
if (!['on', 'off'].includes(action) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) {
  console.error('Usage: e2e-availability.mjs <on|off> <slug>')
  process.exit(1)
}

const client = await connectDev()
try {
  if (action === 'on') {
    const { rowCount } = await client.query(
      `insert into public.availabilities (driver_id, town_id, available_until)
       select id, town_id, now() + interval '1 hour' from public.drivers where slug = $1
       on conflict (driver_id) do update set available_until = excluded.available_until`,
      [slug],
    )
    if (rowCount === 0) throw new Error(`Driver ${slug} does not exist`)
  } else {
    await client.query(
      'delete from public.availabilities where driver_id in (select id from public.drivers where slug = $1)',
      [slug],
    )
  }
} finally {
  await client.end()
}
