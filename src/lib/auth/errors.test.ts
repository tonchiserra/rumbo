import { afterEach, describe, expect, it, vi } from 'vitest'
import { AUTH_MESSAGES, passwordUpdateFailure, signInFailure, signUpResult } from './errors'

afterEach(() => {
  vi.restoreAllMocks()
})

function error(code: string | undefined, status = 400) {
  return { code, status, message: `raw ${code ?? 'error'}` }
}

describe('signInFailure', () => {
  it('never says whether the email has an account', () => {
    for (const code of ['invalid_credentials', 'user_not_found', 'validation_failed']) {
      expect(signInFailure(error(code))).toEqual({
        ok: false,
        error: { code: 'invalid', message: 'Email o contraseña incorrectos.' },
      })
    }
  })

  it('asks to confirm the email', () => {
    expect(signInFailure(error('email_not_confirmed'))).toEqual({
      ok: false,
      error: { code: 'forbidden', message: 'Confirmá tu email antes de ingresar.' },
    })
  })

  it('maps rate limits by code or by status', () => {
    expect(signInFailure(error('over_request_rate_limit', 429))).toMatchObject({ error: { code: 'rate-limited' } })
    expect(signInFailure(error(undefined, 429))).toMatchObject({ error: { code: 'rate-limited' } })
  })

  it('logs anything else and shows a generic message, never the raw one', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const result = signInFailure(error('unexpected_failure', 500))
    expect(result).toEqual({ ok: false, error: { code: 'internal', message: AUTH_MESSAGES.signInFailed } })
    expect(JSON.stringify(result)).not.toContain('raw')
    expect(log).toHaveBeenCalledWith('[auth] could not sign in: unexpected_failure')
  })
})

describe('signUpResult', () => {
  it('succeeds without an error', () => {
    expect(signUpResult(null)).toEqual({ ok: true, data: undefined })
  })

  it('treats an email that already has an account like a new one (no enumeration)', () => {
    expect(signUpResult(error('user_already_exists', 422))).toEqual({ ok: true, data: undefined })
    expect(signUpResult(error('email_exists', 422))).toEqual({ ok: true, data: undefined })
  })

  it('points a weak password and an unusable email to their fields', () => {
    expect(signUpResult(error('weak_password', 422))).toEqual({
      ok: false,
      error: {
        code: 'invalid',
        message: 'Revisá los datos marcados.',
        fields: { password: 'La contraseña es muy débil. Al menos 10 caracteres, con letras y números.' },
      },
    })
    expect(signUpResult(error('email_address_not_authorized'))).toMatchObject({
      error: { code: 'invalid', fields: { email: AUTH_MESSAGES.emailUnavailable } },
    })
  })

  it('explains the email rate limit and closed sign-ups', () => {
    expect(signUpResult(error('over_email_send_rate_limit', 429))).toEqual({
      ok: false,
      error: { code: 'rate-limited', message: AUTH_MESSAGES.tooManyEmails },
    })
    expect(signUpResult(error('signup_disabled', 422))).toMatchObject({ error: { code: 'forbidden', message: AUTH_MESSAGES.signUpClosed } })
  })

  it('logs anything else', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(signUpResult(error(undefined, 500))).toMatchObject({ error: { code: 'internal', message: AUTH_MESSAGES.signUpFailed } })
    expect(log).toHaveBeenCalledWith('[auth] could not sign up: status 500')
  })
})

describe('passwordUpdateFailure', () => {
  it('asks for a different password', () => {
    expect(passwordUpdateFailure(error('same_password', 422))).toMatchObject({
      error: { code: 'invalid', fields: { password: 'Elegí una contraseña distinta de la que tenías.' } },
    })
  })

  it('an expired session asks to sign in again', () => {
    expect(passwordUpdateFailure(error('session_not_found', 403))).toEqual({
      ok: false,
      error: { code: 'unauthenticated', message: 'Tu sesión venció. Volvé a ingresar.' },
    })
  })

  it('logs anything else', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(passwordUpdateFailure(error('unexpected_failure', 500))).toMatchObject({
      error: { code: 'internal', message: AUTH_MESSAGES.passwordUpdateFailed },
    })
  })
})
