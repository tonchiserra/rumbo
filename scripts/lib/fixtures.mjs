const TEST_EMAIL = /^[a-z0-9.+-]+@test\.local$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

/**
 * Arguments of scripts/e2e-fixtures.mjs. Only E2E test users (@test.local) and valid slugs:
 * the script never touches a real account.
 * @param {string[]} args
 * @returns {{ name: 'reset-user' | 'clear-ride-requests', email: string } | { name: 'invite', slug: string }}
 */
export function parseFixtureArgs(args) {
  const [name, value = ''] = args
  if (name === 'reset-user' && TEST_EMAIL.test(value)) return { name, email: value }
  if (name === 'clear-ride-requests' && TEST_EMAIL.test(value)) return { name, email: value }
  if (name === 'invite' && SLUG.test(value)) return { name, slug: value }
  throw new Error('Usage: e2e-fixtures.mjs reset-user <user@test.local> | clear-ride-requests <user@test.local> | invite <slug>')
}
