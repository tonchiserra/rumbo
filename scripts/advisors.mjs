// Runs the Supabase advisors (security and performance) against the cloud DEVELOPMENT project and
// fails on any WARN/ERROR finding that is not in supabase/advisors-allowlist.json (each entry has a
// reason). The production workflow (scripts/production.mjs, plan 5 task 6) reuses the same allowlist
// and report.
// With --remote the CLI reads the advisors through the Management API: it needs the CLI login or
// SUPABASE_ACCESS_TOKEN (advisors_read), not the database password.
import { readAllowlist, reportAdvisors } from './lib/advisors.mjs'
import { readDevTarget } from './lib/dev-target.mjs'
import { supabaseJson } from './lib/supabase-cli.mjs'

const allowlist = readAllowlist()
const { ref } = readDevTarget(process.env)
const output = supabaseJson(['db', 'advisors', '--type', 'all', '--level', 'info'], { ref })
process.exit(reportAdvisors(output, allowlist) ? 0 : 1)
