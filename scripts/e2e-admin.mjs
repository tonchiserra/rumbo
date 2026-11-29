// ONLY for the E2E tests: prepares admin fixtures for Totoras in the DEVELOPMENT database.
// Usage:
//   node --env-file-if-exists=.env.db scripts/e2e-admin.mjs clear-month <YYYY-MM>
//   node --env-file-if-exists=.env.db scripts/e2e-admin.mjs pending-driver <slug> <name>
//   node --env-file-if-exists=.env.db scripts/e2e-admin.mjs remove-driver <slug>
import { connectDev } from './lib/connection.mjs'

const TOWN = 'totoras'
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

const [command, value, name] = process.argv.slice(2)
const valid =
  (command === 'clear-month' && MONTH.test(value ?? '')) ||
  (command === 'pending-driver' && SLUG.test(value ?? '') && (name ?? '').trim().length >= 2) ||
  (command === 'remove-driver' && SLUG.test(value ?? ''))
if (!valid) {
  console.error('Usage: e2e-admin.mjs <clear-month YYYY-MM | pending-driver <slug> <name> | remove-driver <slug>>')
  process.exit(1)
}

const client = await connectDev()
try {
  if (command === 'clear-month') {
    await client.query(
      `delete from public.duty_shifts
        where town_id = (select id from public.towns where slug = $1)
          and date >= $2::date and date < ($2::date + interval '1 month')`,
      [TOWN, `${value}-01`],
    )
  } else if (command === 'pending-driver') {
    // A self-registration waiting for approval, as /registro leaves it (without a user account).
    const { rowCount } = await client.query(
      `insert into public.drivers (town_id, slug, name, phone, status, visible, source, consented_at)
       select id, $2, $3, '+5493476000199', 'pending', false, 'signup', now() from public.towns where slug = $1
       on conflict (town_id, slug) do update
         set name = excluded.name, status = 'pending', visible = false, source = 'signup',
             consented_at = excluded.consented_at, user_id = null`,
      [TOWN, value, name],
    )
    if (rowCount === 0) throw new Error(`Town ${TOWN} does not exist`)
  } else {
    // duty_shifts does not cascade: a driver with shifts cannot be deleted.
    await client.query(
      `delete from public.duty_shifts
        where driver_id in (select d.id from public.drivers d join public.towns t on t.id = d.town_id
                             where t.slug = $1 and d.slug = $2)`,
      [TOWN, value],
    )
    await client.query(
      `delete from public.drivers
        where slug = $2 and town_id = (select id from public.towns where slug = $1)`,
      [TOWN, value],
    )
  }
} finally {
  await client.end()
}
