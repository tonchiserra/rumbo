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
