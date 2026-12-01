// Production Auth must match spec 9.1: email + password only (no other provider, no anonymous
// sign-ins), every account confirms its email before signing in, and sign-ups stay open (drivers
// and passengers create their own accounts). Reads the public GET /auth/v1/settings response, which
// does not expose the password rules (those are set in the dashboard, plan 5 task 13).

const REQUIRED = { email: true, phone: false, anonymous_users: false }

/**
 * @param {unknown} settings
 * @returns {string[]} the problems found, empty when the settings are right
 */
export function authSettingsProblems(settings) {
  const external = settings?.external
  if (!external || typeof external !== 'object') return ['the Auth settings have no "external" providers']

  const problems = []
  for (const [provider, expected] of Object.entries(REQUIRED)) {
    if (external[provider] !== expected) {
      problems.push(`${provider} sign-in must be ${expected ? 'enabled' : 'disabled'}`)
    }
  }
  for (const [provider, enabled] of Object.entries(external)) {
    if (!(provider in REQUIRED) && enabled === true) problems.push(`${provider} sign-in must be disabled`)
  }
  if (settings.mailer_autoconfirm !== false) problems.push('email confirmation must be required ("Confirm email" on)')
  if (settings.disable_signup !== false) problems.push('sign-ups must stay open (people create their own accounts)')
  if (settings.saml_enabled === true) problems.push('SAML must be disabled')
  return problems
}
