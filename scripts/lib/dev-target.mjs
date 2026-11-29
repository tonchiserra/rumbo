// Ensures the scripts talk ONLY to the cloud development project.
// Production never gets seed data or pgTAP tests.

const REF_FORMAT = /^[a-z]{20}$/
const DIRECT_HOST = /^db\.([a-z]{20})\.supabase\.co$/
const SSL_PARAMS = ['ssl', 'sslmode', 'sslrootcert', 'sslcert', 'sslkey']

/**
 * @param {Record<string, string | undefined>} env
 * @returns {{ ref: string, connectionString: string, password: string }}
 */
export function readDevTarget(env) {
  const ref = env.SUPABASE_DEV_REF
  if (!ref || !REF_FORMAT.test(ref)) {
    throw new Error('Missing SUPABASE_DEV_REF (20 lowercase letters) in .env.db')
  }
  const prodRef = env.SUPABASE_PROD_REF
  if (prodRef && prodRef === ref) {
    throw new Error('SUPABASE_DEV_REF cannot be the production project')
  }

  const raw = env.SUPABASE_DEV_DB_URL
  if (!raw) throw new Error('Missing SUPABASE_DEV_DB_URL in .env.db')
  if (prodRef && raw.includes(prodRef)) {
    throw new Error('SUPABASE_DEV_DB_URL points to the production project')
  }

  let url
  try {
    url = new URL(raw)
  } catch {
    throw new Error('SUPABASE_DEV_DB_URL is not a valid URL')
  }
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error('SUPABASE_DEV_DB_URL must be a Postgres URL (postgresql://...)')
  }

  const user = decodeURIComponent(url.username)
  const urlRef = user.startsWith('postgres.') ? user.slice('postgres.'.length) : DIRECT_HOST.exec(url.hostname)?.[1]
  if (urlRef !== ref) {
    throw new Error('SUPABASE_DEV_DB_URL does not belong to the SUPABASE_DEV_REF project')
  }
  if (!url.password) throw new Error('SUPABASE_DEV_DB_URL has no password')

  // If the URL has sslmode, pg uses it instead of the `ssl` object with the CA (and "require" verifies nothing).
  for (const param of SSL_PARAMS) url.searchParams.delete(param)

  return { ref, connectionString: url.toString(), password: decodeURIComponent(url.password) }
}
