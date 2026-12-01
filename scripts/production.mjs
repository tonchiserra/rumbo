// The ONLY script that talks to the PRODUCTION Supabase project (guard: scripts/lib/prod-target.mjs).
// Run only by .github/workflows/production.yml, on main, after the owner approves the release:
//   node scripts/production.mjs migrate [--dry-run]   apply the pending migrations
//   node scripts/production.mjs verify                read-only privilege checks
//   node scripts/production.mjs verify-auth           email + password only, confirmations, no anonymous
//   node scripts/production.mjs advisors              security and performance advisors
// It never seeds data and never runs pgTAP. It uses the access token scoped to the production project
// (the CLI opens a temporary login role with it): never the database password.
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
  if (problems.length === 0) console.log('✓ Auth: email + password only, confirmations on, no anonymous sign-ins, sign-ups open.')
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
