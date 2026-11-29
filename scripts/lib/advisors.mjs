// Filters Supabase advisor findings (security and performance) against an explicit, reviewed allowlist.
import { readFileSync } from 'node:fs'

const BLOCKING_LEVELS = new Set(['WARN', 'ERROR'])
const ALLOWLIST_FILE = new URL('../../supabase/advisors-allowlist.json', import.meta.url)
// An entry targets either a database object (`schema.name`: a function or a table) or a
// project-level entity (for example `Auth`), whose findings come without a schema.
const TARGET_FIELDS = ['object', 'entity']
const FIELDS = new Set(['lint', 'reason', ...TARGET_FIELDS])
const OBJECT_FORMAT = /^[^.\s]+\.[^.\s]+$/

/** @param {unknown} value */
const isNonEmpty = (value) => typeof value === 'string' && value.trim() !== ''

/**
 * What a finding is about: `schema.name` for database objects, `entity:<Entity>` for
 * project-level settings.
 * @param {{ metadata?: { schema?: string, name?: string, entity?: string } }} finding
 */
function findingTarget(finding) {
  const metadata = finding.metadata ?? {}
  return metadata.schema ? `${metadata.schema}.${metadata.name}` : `entity:${metadata.entity}`
}

/** @param {{ object?: string, entity?: string }} entry */
function entryTarget(entry) {
  return 'object' in entry ? entry.object : `entity:${entry.entity}`
}

/**
 * WARN/ERROR findings that are not accepted. An allowlist entry only covers WARN findings of one
 * lint on one target (an `object` or an `entity`): an ERROR always blocks.
 * @param {{ name: string, level: string, metadata?: { schema?: string, name?: string, entity?: string } }[] | undefined} results
 * @param {({ lint: string, object: string, reason: string } | { lint: string, entity: string, reason: string })[]} allowlist
 */
export function unexpectedFindings(results, allowlist) {
  const accepted = new Set(allowlist.map((entry) => `${entry.lint}|${entryTarget(entry)}`))
  return (results ?? []).filter((finding) => {
    if (!BLOCKING_LEVELS.has(finding.level)) return false
    if (finding.level === 'ERROR') return true
    return !accepted.has(`${finding.name}|${findingTarget(finding)}`)
  })
}

/**
 * Every entry needs a lint, exactly one target (`object` as `schema.name`, or `entity`) and a real
 * reason. Unknown fields (such as the old `function`) and duplicates are rejected. Returns the same list.
 * @param {unknown} entries
 */
export function validateAllowlist(entries) {
  if (!Array.isArray(entries)) throw new Error('The advisors allowlist must be a JSON array')
  const seen = new Set()
  for (const entry of entries) {
    const label = JSON.stringify(entry)
    if (typeof entry !== 'object' || entry === null) throw new Error(`Allowlist entry ${label} is not an object`)
    const unknown = Object.keys(entry).filter((key) => !FIELDS.has(key))
    if (unknown.length > 0) {
      throw new Error(`Allowlist entry ${label} has unknown fields (${unknown.join(', ')}): use "object" or "entity"`)
    }
    for (const field of ['lint', 'reason']) {
      if (!isNonEmpty(entry[field])) throw new Error(`Allowlist entry ${label} needs a non-empty "${field}"`)
    }
    const targets = TARGET_FIELDS.filter((field) => field in entry)
    if (targets.length !== 1 || !isNonEmpty(entry[targets[0]])) {
      throw new Error(`Allowlist entry ${label} needs exactly one non-empty "object" (schema.name) or "entity"`)
    }
    if ('object' in entry && !OBJECT_FORMAT.test(entry.object)) {
      throw new Error(`Allowlist entry ${label}: "object" must be schema.name`)
    }
    const key = `${entry.lint}|${entryTarget(entry)}`
    if (seen.has(key)) throw new Error(`Allowlist has a duplicate entry: ${key}`)
    seen.add(key)
  }
  return entries
}

/** Reads and validates supabase/advisors-allowlist.json. */
export function readAllowlist() {
  return validateAllowlist(JSON.parse(readFileSync(ALLOWLIST_FILE, 'utf8')))
}

/**
 * `-o json --agent no` prints a plain array; agent mode wraps it as { results: [...] }.
 * @param {unknown} output
 */
export function advisorFindings(output) {
  return Array.isArray(output) ? output : (output?.results ?? [])
}

/**
 * Prints the summary and the blocking findings. Returns true when nothing blocks.
 * @param {unknown} output JSON printed by `supabase db advisors`
 * @param {({ lint: string, object: string, reason: string } | { lint: string, entity: string, reason: string })[]} allowlist
 * @param {{ log: (message: string) => void, error: (message: string) => void }} log
 */
export function reportAdvisors(output, allowlist, log = console) {
  const findings = advisorFindings(output)
  const blocking = unexpectedFindings(findings, allowlist)
  const counts = findings.reduce((acc, f) => ({ ...acc, [f.level]: (acc[f.level] ?? 0) + 1 }), {})
  log.log(`Advisors: ${JSON.stringify(counts)} (${findings.length - blocking.length} accepted or informational).`)
  for (const finding of blocking) log.error(`✗ [${finding.level}] ${finding.name}: ${finding.detail}`)
  if (blocking.length === 0) log.log('No unexpected WARN or ERROR findings.')
  return blocking.length === 0
}
