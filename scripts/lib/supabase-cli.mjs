// Runs the pinned Supabase CLI (devDependency) against ONE hosted project. The caller picks the
// project: dev scripts pass readDevTarget().ref; scripts/production.mjs passes readProdTarget().ref.
import { spawnSync } from 'node:child_process'

/** @param {string[]} args @param {string} ref */
function cliArgs(args, ref) {
  return ['exec', 'supabase', ...args, '--agent', 'no', `--remote=${ref}`]
}

/**
 * Runs a command with `-o json` and returns the parsed standard output.
 * @param {string[]} args without --remote, -o or --agent
 * @param {{ ref: string, env?: Record<string, string | undefined> }} target
 * @returns {unknown}
 */
export function supabaseJson(args, { ref, env = process.env }) {
  const result = spawnSync('pnpm', cliArgs([...args, '-o', 'json'], ref), {
    env,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  })
  if (result.status !== 0) {
    throw new Error(`supabase ${args.join(' ')} failed (exit ${result.status ?? 'none'}):\n${result.stderr || result.stdout}`)
  }
  return JSON.parse(result.stdout.trim())
}

/**
 * Runs a command and streams its output (for commands whose text output is the point, like db push).
 * @param {string[]} args without --remote or --agent
 * @param {{ ref: string, env?: Record<string, string | undefined> }} target
 */
export function supabaseRun(args, { ref, env = process.env }) {
  const result = spawnSync('pnpm', cliArgs(args, ref), { env, stdio: 'inherit' })
  if (result.status !== 0) throw new Error(`supabase ${args.join(' ')} failed (exit ${result.status ?? 'none'})`)
}
