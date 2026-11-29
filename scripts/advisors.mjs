// Runs the Supabase security advisors against the cloud DEVELOPMENT project and fails on any
// WARN/ERROR finding that is not in supabase/advisors-allowlist.json (each entry has a reason).
// Performance advisors are reviewed separately (plan 5).
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { unexpectedFindings } from './lib/advisors.mjs'
import { readDevTarget } from './lib/dev-target.mjs'

const ALLOWLIST = new URL('../supabase/advisors-allowlist.json', import.meta.url)

const { ref, password } = readDevTarget(process.env)
const result = spawnSync(
  'pnpm',
  ['exec', 'supabase', 'db', 'advisors', '--type', 'security', '--level', 'info', '-o', 'json', `--remote=${ref}`],
  { env: { ...process.env, SUPABASE_DB_PASSWORD: password }, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 },
)
if (result.status !== 0) {
  console.error(result.stderr || result.stdout)
  process.exit(result.status ?? 1)
}

// `-o json` prints a plain array; the agent-mode default wraps it as { results: [...] }.
const output = JSON.parse(result.stdout.trim())
const findings = Array.isArray(output) ? output : (output.results ?? [])
const blocking = unexpectedFindings(findings, JSON.parse(readFileSync(ALLOWLIST, 'utf8')))

const counts = findings.reduce((acc, f) => ({ ...acc, [f.level]: (acc[f.level] ?? 0) + 1 }), {})
console.log(`Advisors: ${JSON.stringify(counts)} (${findings.length - blocking.length} accepted or informational).`)

if (blocking.length > 0) {
  for (const finding of blocking) console.error(`✗ [${finding.level}] ${finding.name}: ${finding.detail}`)
  process.exit(1)
}
console.log('No unexpected WARN or ERROR findings.')
