// Filters Supabase advisor findings against an explicit, reviewed allowlist.

const BLOCKING_LEVELS = new Set(['WARN', 'ERROR'])

/**
 * WARN/ERROR findings that are not accepted. An allowlist entry only covers WARN findings
 * of one lint on one function: an ERROR always blocks.
 * @param {{ name: string, level: string, metadata?: { schema?: string, name?: string } }[] | undefined} results
 * @param {{ lint: string, function: string, reason: string }[]} allowlist
 */
export function unexpectedFindings(results, allowlist) {
  const accepted = new Set(allowlist.map((entry) => `${entry.lint}|${entry.function}`))
  return (results ?? []).filter((finding) => {
    if (!BLOCKING_LEVELS.has(finding.level)) return false
    if (finding.level === 'ERROR') return true
    const target = `${finding.metadata?.schema}.${finding.metadata?.name}`
    return !accepted.has(`${finding.name}|${target}`)
  })
}
