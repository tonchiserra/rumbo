import { execFileSync } from 'node:child_process'

// Writes to the development database through scripts/e2e-fixtures.mjs (the publishable key cannot).
function fixture(...args: string[]): string {
  return execFileSync('node', ['--env-file-if-exists=.env.db', 'scripts/e2e-fixtures.mjs', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim()
}

/** Leaves the test user without a driver profile, as after the seed. */
export function resetTestUser(email: `${string}@test.local`): void {
  fixture('reset-user', email)
}

/** Deletes the test user's ride requests: no open request left, and back under the hourly limit. */
export function clearRideRequests(email: `${string}@test.local`): void {
  fixture('clear-ride-requests', email)
}

/** A fresh invitation token for that driver, who is left unclaimed and hidden. */
export function createInvitation(slug: string): string {
  return fixture('invite', slug)
}
