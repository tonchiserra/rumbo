// Runs the read-only privilege checks (supabase/checks/privileges.sql) against the cloud
// DEVELOPMENT project. The production workflow runs the same file against production.
import { PRIVILEGE_CHECKS_FILE, printChecks, readChecks } from './lib/checks.mjs'
import { readDevTarget } from './lib/dev-target.mjs'
import { supabaseJson } from './lib/supabase-cli.mjs'

const { ref } = readDevTarget(process.env)
const output = supabaseJson(['db', 'query', '--read-only', '-f', PRIVILEGE_CHECKS_FILE], { ref })
process.exit(printChecks(readChecks(output)) ? 0 : 1)
