// Filters Supabase advisor findings against an explicit, reviewed allowlist.

const BLOCKING_LEVELS = new Set(['WARN', 'ERROR'])

/**
 * What a finding is about: `schema.name` for database objects, `entity:<Entity>` for
 * project-level settings (for example Auth), which come without a schema.
 * @param {{ metadata?: { schema?: string, name?: string, entity?: string } }} finding
 */
function targetOf(finding) {
  const metadata = finding.metadata ?? {}
  return metadata.schema ? `${metadata.schema}.${metadata.name}` : `entity:${metadata.entity}`
}

/**
 * WARN/ERROR findings that are not accepted. An allowlist entry covers WARN findings of one lint
 * on one target: a function (`function: "schema.name"`) or a project-level entity
 * (`entity: "Auth"`). An ERROR always blocks.
 * @param {{ name: string, level: string, metadata?: { schema?: string, name?: string, entity?: string } }[] | undefined} results
 * @param {({ lint: string, function: string, reason: string } | { lint: string, entity: string, reason: string })[]} allowlist
 */
export function unexpectedFindings(results, allowlist) {
  const accepted = new Set(
    allowlist.map((entry) => `${entry.lint}|${'function' in entry ? entry.function : `entity:${entry.entity}`}`),
  )
  return (results ?? []).filter((finding) => {
    if (!BLOCKING_LEVELS.has(finding.level)) return false
    if (finding.level === 'ERROR') return true
    return !accepted.has(`${finding.name}|${targetOf(finding)}`)
  })
}
