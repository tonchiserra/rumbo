// Reads the pgTAP output (TAP text) returned by the SELECTs of each test file.

const PLAN = /^1\.\.(\d+)$/
const TEST = /^(not )?ok (\d+)(?: - (.*))?$/

/**
 * @param {string[]} lines
 * @returns {{ plan: number | null, passed: number, failed: { number: number, description: string }[], diagnostics: string[], ok: boolean }}
 */
export function parseTap(lines) {
  let plan = null
  let passed = 0
  const failed = []
  const diagnostics = []

  for (const line of lines) {
    const planMatch = PLAN.exec(line)
    if (planMatch) {
      plan = Number(planMatch[1])
      continue
    }
    const testMatch = TEST.exec(line)
    if (testMatch) {
      if (testMatch[1]) {
        failed.push({ number: Number(testMatch[2]), description: testMatch[3] ?? '' })
      } else {
        passed++
      }
      continue
    }
    if (line.startsWith('#')) diagnostics.push(line)
  }

  return { plan, passed, failed, diagnostics, ok: plan !== null && failed.length === 0 && passed === plan }
}

/**
 * `pg` returns an array of results if the query has several statements, or a single one if it has one.
 * @param {{ rows: Record<string, unknown>[] } | { rows: Record<string, unknown>[] }[]} results
 * @returns {string[]}
 */
export function extractTapLines(results) {
  const list = Array.isArray(results) ? results : [results]
  const lines = []
  for (const result of list) {
    for (const row of result.rows ?? []) {
      for (const value of Object.values(row)) {
        if (typeof value === 'string') lines.push(...value.split('\n'))
      }
    }
  }
  return lines
}

/**
 * The tests empty tables: they only run if wrapped in a transaction that is rolled back.
 * @param {string} sql
 * @returns {string | null} the problem found, or null if the file is safe
 */
export function checkIsolation(sql) {
  const clean = sql.replace(/--.*$/gm, '').trim().toLowerCase()
  if (!clean.startsWith('begin;')) return 'the file must start with "begin;"'
  if (!clean.endsWith('rollback;')) return 'the file must end with "rollback;"'
  if (/\bcommit\b/.test(clean)) return 'the file cannot contain "commit"'
  return null
}
