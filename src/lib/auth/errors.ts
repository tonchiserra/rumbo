import { ERROR_MESSAGES, failure, success, type ActionResult } from '@/lib/actions/result'
import { AUTH_FORM_FIELDS, PASSWORD_HINT } from './forms'

/** What the mappers read from a Supabase AuthError (`code` comes from the API, `status` is the HTTP status). */
export type AuthErrorLike = { code?: string; status?: number; message: string }

/**
 * Spanish messages of the auth forms. Sign-in never says whether an email has an account: a wrong
 * password and an unknown email get the same message, and "confirmá tu email" only shows after the
 * right password (Auth checks the password first).
 */
export const AUTH_MESSAGES = {
  invalidCredentials: 'Email o contraseña incorrectos.',
  emailNotConfirmed: 'Confirmá tu email antes de ingresar.',
  signInFailed: 'No pudimos iniciar sesión. Probá de nuevo en unos segundos.',
  tooManyEmails: 'Mandamos demasiados mails en poco tiempo. Esperá un rato y probá de nuevo.',
  emailUnavailable: 'No podemos mandar mails a esa dirección. Revisá que esté bien escrita o probá con otra.',
  signUpClosed: 'Por ahora no se pueden crear cuentas nuevas.',
  signUpFailed: 'No pudimos crear la cuenta. Probá de nuevo en unos segundos.',
  weakPassword: `La contraseña es muy débil. ${PASSWORD_HINT}`,
  samePassword: 'Elegí una contraseña distinta de la que tenías.',
  passwordUpdateFailed: 'No pudimos cambiar la contraseña. Probá de nuevo en unos segundos.',
} as const

const RATE_LIMIT_CODES = new Set(['over_request_rate_limit', 'over_email_send_rate_limit'])

function isRateLimit(error: AuthErrorLike): boolean {
  return error.status === 429 || (error.code !== undefined && RATE_LIMIT_CODES.has(error.code))
}

function unexpected(context: string, error: AuthErrorLike): void {
  console.error(`[auth] ${context}: ${error.code ?? `status ${error.status ?? 'unknown'}`}`)
}

/** signInWithPassword failed. */
export function signInFailure(error: AuthErrorLike): ActionResult<never> {
  switch (error.code) {
    case 'invalid_credentials':
    case 'user_not_found':
    case 'validation_failed':
      return failure('invalid', AUTH_MESSAGES.invalidCredentials)
    case 'email_not_confirmed':
      return failure('forbidden', AUTH_MESSAGES.emailNotConfirmed)
  }
  if (isRateLimit(error)) return failure('rate-limited', ERROR_MESSAGES['rate-limited'])
  unexpected('could not sign in', error)
  return failure('internal', AUTH_MESSAGES.signInFailed)
}

/**
 * Result of signUp. An email that already has an account gets the same success as a new one (with
 * "Confirm email" on, Auth already answers with an obfuscated user and sends nothing).
 */
export function signUpResult(error: AuthErrorLike | null): ActionResult {
  if (!error) return success(undefined)
  switch (error.code) {
    case 'user_already_exists':
    case 'email_exists':
      return success(undefined)
    case 'weak_password':
      return failure('invalid', ERROR_MESSAGES.invalid, { [AUTH_FORM_FIELDS.password]: AUTH_MESSAGES.weakPassword })
    case 'email_address_invalid':
    case 'email_address_not_authorized':
      return failure('invalid', ERROR_MESSAGES.invalid, { [AUTH_FORM_FIELDS.email]: AUTH_MESSAGES.emailUnavailable })
    case 'signup_disabled':
    case 'email_provider_disabled':
      return failure('forbidden', AUTH_MESSAGES.signUpClosed)
  }
  if (isRateLimit(error)) return failure('rate-limited', AUTH_MESSAGES.tooManyEmails)
  unexpected('could not sign up', error)
  return failure('internal', AUTH_MESSAGES.signUpFailed)
}

/** updateUser({ password }) failed. */
export function passwordUpdateFailure(error: AuthErrorLike): ActionResult<never> {
  switch (error.code) {
    case 'same_password':
      return failure('invalid', ERROR_MESSAGES.invalid, { [AUTH_FORM_FIELDS.password]: AUTH_MESSAGES.samePassword })
    case 'weak_password':
      return failure('invalid', ERROR_MESSAGES.invalid, { [AUTH_FORM_FIELDS.password]: AUTH_MESSAGES.weakPassword })
    case 'session_not_found':
    case 'session_expired':
    case 'bad_jwt':
      return failure('unauthenticated', ERROR_MESSAGES.unauthenticated)
  }
  if (isRateLimit(error)) return failure('rate-limited', ERROR_MESSAGES['rate-limited'])
  unexpected('could not update the password', error)
  return failure('internal', AUTH_MESSAGES.passwordUpdateFailed)
}
