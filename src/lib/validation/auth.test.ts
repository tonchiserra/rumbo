import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { passwordSchema, readNewPasswordForm, readPasswordResetForm, readSignInForm, readSignUpForm } from './auth'

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.append(name, value)
  return data
}

function firstError(password: string): string | undefined {
  const result = passwordSchema.safeParse(password)
  return result.success ? undefined : result.error.issues[0]?.message
}

describe('passwordSchema', () => {
  it.each(['remis2026ok', 'abcdefghi1', '1234567890a', 'con espacios 1', 'ÑandúRemis7', `${'a'.repeat(71)}1`])(
    'accepts %j',
    (password) => {
      expect(passwordSchema.safeParse(password).success).toBe(true)
    },
  )

  it('needs at least 10 characters', () => {
    expect(firstError('abc123')).toBe('La contraseña tiene que tener al menos 10 caracteres.')
    expect(firstError('abcdefgh1')).toBe('La contraseña tiene que tener al menos 10 caracteres.')
    expect(firstError('')).toBe('La contraseña tiene que tener al menos 10 caracteres.')
  })

  it('needs a letter and a digit (the same sets as Auth: a-z, A-Z and 0-9)', () => {
    expect(firstError('abcdefghijkl')).toBe('La contraseña tiene que tener letras y números.')
    expect(firstError('1234567890123')).toBe('La contraseña tiene que tener letras y números.')
    expect(firstError('ñññññññññ123')).toBe('La contraseña tiene que tener letras y números.')
  })

  it('rejects more than 72 bytes, which Auth cannot hash', () => {
    expect(firstError(`${'a'.repeat(72)}1`)).toBe('La contraseña es demasiado larga: usá hasta 72 caracteres.')
    // 36 two-byte letters are 72 bytes: one more digit goes over.
    expect(firstError(`${'ñ'.repeat(36)}a1`)).toBe('La contraseña es demasiado larga: usá hasta 72 caracteres.')
  })

  it('never trims a password', () => {
    expect(passwordSchema.parse('  remis2026  ')).toBe('  remis2026  ')
  })
})

describe('readSignInForm', () => {
  it('trims the email and does not apply the password rules', () => {
    const result = readSignInForm(form({ email: '  ana@test.local ', password: 'x' }))
    expect(result.data).toEqual({ email: 'ana@test.local', password: 'x' })
  })

  it('asks for both fields', () => {
    const result = readSignInForm(form({}))
    expect(result.success).toBe(false)
    expect(fieldErrors(result.error!)).toEqual({ email: 'Escribí tu email.', password: 'Escribí tu contraseña.' })
  })

  it('checks the email format', () => {
    const result = readSignInForm(form({ email: 'ana', password: 'x' }))
    expect(fieldErrors(result.error!)).toEqual({ email: 'Revisá el email: tiene que ser como nombre@ejemplo.com.' })
  })
})

describe('readSignUpForm', () => {
  it('accepts a valid account', () => {
    const result = readSignUpForm(form({ email: 'nora@example.com', password: 'remis2026ok', confirmPassword: 'remis2026ok' }))
    expect(result.data).toEqual({ email: 'nora@example.com', password: 'remis2026ok', confirmPassword: 'remis2026ok' })
  })

  it('explains a password that is too short', () => {
    const result = readSignUpForm(form({ email: 'nora@example.com', password: 'abc1', confirmPassword: 'abc1' }))
    expect(fieldErrors(result.error!)).toEqual({ password: 'La contraseña tiene que tener al menos 10 caracteres.' })
  })

  it('needs the repeated password to match', () => {
    const result = readSignUpForm(form({ email: 'nora@example.com', password: 'remis2026ok', confirmPassword: 'remis2026OK' }))
    expect(fieldErrors(result.error!)).toEqual({ confirmPassword: 'Las contraseñas no coinciden.' })
  })

  it('reports the email and the password at once', () => {
    const result = readSignUpForm(form({ email: '', password: 'short', confirmPassword: 'short' }))
    expect(fieldErrors(result.error!)).toMatchObject({
      email: 'Escribí tu email.',
      password: 'La contraseña tiene que tener al menos 10 caracteres.',
    })
  })
})

describe('readPasswordResetForm', () => {
  it('only needs a valid email', () => {
    expect(readPasswordResetForm(form({ email: ' nora@example.com ' })).data).toEqual({ email: 'nora@example.com' })
    expect(fieldErrors(readPasswordResetForm(form({ email: 'nora@' })).error!)).toEqual({
      email: 'Revisá el email: tiene que ser como nombre@ejemplo.com.',
    })
  })
})

describe('readNewPasswordForm', () => {
  it('applies the password rules and the match', () => {
    expect(readNewPasswordForm(form({ password: 'remis2026ok', confirmPassword: 'remis2026ok' })).success).toBe(true)
    expect(fieldErrors(readNewPasswordForm(form({ password: 'remisremis', confirmPassword: 'remisremis' })).error!)).toEqual({
      password: 'La contraseña tiene que tener letras y números.',
    })
    expect(fieldErrors(readNewPasswordForm(form({ password: 'remis2026ok', confirmPassword: '' })).error!)).toEqual({
      confirmPassword: 'Las contraseñas no coinciden.',
    })
  })
})
