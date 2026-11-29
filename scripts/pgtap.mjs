// Runs the pgTAP tests in supabase/tests against the cloud DEVELOPMENT database.
// Usage: pnpm db:test [filter...]   (e.g. pnpm db:test 02 04)
import { readdirSync, readFileSync } from 'node:fs'
import { connectDev } from './lib/connection.mjs'
import { checkIsolation, extractTapLines, parseTap } from './lib/tap.mjs'

const DIRECTORY = new URL('../supabase/tests/', import.meta.url)
const filters = process.argv.slice(2)

const files = readdirSync(DIRECTORY)
  .filter((file) => file.endsWith('_test.sql'))
  .filter((file) => filters.length === 0 || filters.some((filter) => file.includes(filter)))
  .sort()

if (files.length === 0) {
  console.error('No test files match.')
  process.exit(1)
}

let totalPassed = 0
let filesWithFailures = 0

for (const file of files) {
  const sql = readFileSync(new URL(file, DIRECTORY), 'utf8')
  const problem = checkIsolation(sql)
  if (problem) {
    filesWithFailures++
    console.error(`✗ ${file}: ${problem}`)
    continue
  }

  const client = await connectDev()
  try {
    const summary = parseTap(extractTapLines(await client.query(sql)))
    totalPassed += summary.passed
    if (summary.ok) {
      console.log(`✓ ${file}: ${summary.passed}/${summary.plan}`)
    } else {
      filesWithFailures++
      console.error(`✗ ${file}: ${summary.passed}/${summary.plan ?? '?'}`)
      for (const failure of summary.failed) console.error(`    not ok ${failure.number} - ${failure.description}`)
      for (const diagnostic of summary.diagnostics) console.error(`    ${diagnostic}`)
    }
  } catch (error) {
    filesWithFailures++
    console.error(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`)
    await client.query('rollback').catch(() => {})
  } finally {
    await client.end()
  }
}

console.log(`\n${totalPassed} tests passed, ${filesWithFailures} file(s) with failures.`)
process.exit(filesWithFailures === 0 ? 0 : 1)
