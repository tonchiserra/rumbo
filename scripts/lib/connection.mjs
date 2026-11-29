import { readFileSync } from 'node:fs'
import pg from 'pg'
import { readDevTarget } from './dev-target.mjs'

// Supabase root CA (public). Downloaded from the dashboard: see supabase/certificates/README.md.
const CERTIFICATE = new URL('../../supabase/certificates/prod-ca-2021.crt', import.meta.url)

/** Opens a connection to the DEVELOPMENT database, verifying the server certificate. */
export async function connectDev() {
  const { connectionString } = readDevTarget(process.env)
  const client = new pg.Client({
    connectionString,
    ssl: { ca: readFileSync(CERTIFICATE, 'utf8'), rejectUnauthorized: true },
    application_name: 'rumbo-scripts',
  })
  await client.connect()
  return client
}
