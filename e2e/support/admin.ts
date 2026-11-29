import { execFileSync } from 'node:child_process'

/** Admin fixtures in the development database (scripts/e2e-admin.mjs): the publishable key cannot write them. */
export function adminFixture(...args: string[]): void {
  execFileSync('node', ['--env-file-if-exists=.env.db', 'scripts/e2e-admin.mjs', ...args], { stdio: 'inherit' })
}
