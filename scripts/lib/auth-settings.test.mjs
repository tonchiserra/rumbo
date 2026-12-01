import { describe, expect, it } from 'vitest'
import { authSettingsProblems } from './auth-settings.mjs'

// The real GET /auth/v1/settings response of rumbo-desarrollo on 2026-11-30, trimmed: the setup
// production must have too (spec 9.1).
const EXPECTED = {
  external: { anonymous_users: false, apple: false, github: false, google: false, email: true, phone: false },
  disable_signup: false,
  mailer_autoconfirm: false,
  phone_autoconfirm: false,
  saml_enabled: false,
}

describe('authSettingsProblems', () => {
  it('accepts email + password only, with confirmations and open sign-ups', () => {
    expect(authSettingsProblems(EXPECTED)).toEqual([])
  })

  it('flags email sign-in turned off and anonymous sign-ins turned on', () => {
    const settings = { ...EXPECTED, external: { ...EXPECTED.external, email: false, anonymous_users: true } }
    expect(authSettingsProblems(settings)).toEqual(['email sign-in must be enabled', 'anonymous_users sign-in must be disabled'])
  })

  it('flags any other provider', () => {
    const settings = { ...EXPECTED, external: { ...EXPECTED.external, google: true, github: true } }
    // In the order of the response (github comes before google there).
    expect(authSettingsProblems(settings)).toEqual(['github sign-in must be disabled', 'google sign-in must be disabled'])
  })

  it('flags accounts that skip the email confirmation', () => {
    expect(authSettingsProblems({ ...EXPECTED, mailer_autoconfirm: true })).toEqual([
      'email confirmation must be required ("Confirm email" on)',
    ])
  })

  it('flags closed sign-ups and SAML', () => {
    expect(authSettingsProblems({ ...EXPECTED, disable_signup: true, saml_enabled: true })).toEqual([
      'sign-ups must stay open (people create their own accounts)',
      'SAML must be disabled',
    ])
  })

  it('flags a response without providers', () => {
    expect(authSettingsProblems({})).toEqual(['the Auth settings have no "external" providers'])
  })
})
