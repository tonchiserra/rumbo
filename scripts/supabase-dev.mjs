// Runs the Supabase CLI ALWAYS against the cloud DEVELOPMENT project.
// Usage: node scripts/supabase-dev.mjs <command...> [--save-to <file>]
// --save-to writes the standard output to the file only if the command succeeds.
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { readDevTarget } from './lib/dev-target.mjs'

const { ref, password } = readDevTarget(process.env)
const args = process.argv.slice(2)

let outputFile = null
const index = args.indexOf('--save-to')
if (index !== -1) {
  outputFile = args[index + 1]
  if (!outputFile) {
    console.error('Missing the file after --save-to')
    process.exit(1)
  }
  args.splice(index, 2)
}

const result = spawnSync('pnpm', ['exec', 'supabase', ...args, `--remote=${ref}`], {
  env: { ...process.env, SUPABASE_DB_PASSWORD: password },
  stdio: outputFile ? ['inherit', 'pipe', 'inherit'] : 'inherit',
  encoding: 'utf8',
  maxBuffer: 20 * 1024 * 1024,
})

if (result.status !== 0) process.exit(result.status ?? 1)
if (outputFile) {
  writeFileSync(outputFile, result.stdout)
  console.log(`Saved to ${outputFile}`)
}
