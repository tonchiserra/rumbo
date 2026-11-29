// Read-only checks (supabase/checks/*.sql): each row is { name, ok }.
import { fileURLToPath } from 'node:url'

/** Shared by development (pnpm db:verify) and production (scripts/production.mjs verify). */
export const PRIVILEGE_CHECKS_FILE = fileURLToPath(new URL('../../supabase/checks/privileges.sql', import.meta.url))

/**
 * @param {unknown} output JSON printed by `supabase db query -o json --agent no`
 * @returns {{ name: string, ok: boolean }[]}
 */
export function readChecks(output) {
  if (!Array.isArray(output) || output.length === 0) {
    throw new Error('The checks returned no rows: expected a JSON array of { name, ok }')
  }
  return output.map((row) => {
    if (typeof row?.name !== 'string' || typeof row?.ok !== 'boolean') {
      throw new Error(`Unexpected check row: ${JSON.stringify(row)}`)
    }
    return { name: row.name, ok: row.ok }
  })
}

/**
 * Prints one line per check. Returns true when every check passed.
 * @param {{ name: string, ok: boolean }[]} checks
 * @param {{ log: (message: string) => void, error: (message: string) => void }} log
 */
export function printChecks(checks, log = console) {
  for (const check of checks) {
    if (check.ok) log.log(`✓ ${check.name}`)
    else log.error(`✗ ${check.name}`)
  }
  const passed = checks.filter((check) => check.ok).length
  log.log(`\n${passed}/${checks.length} checks passed.`)
  return passed === checks.length
}
