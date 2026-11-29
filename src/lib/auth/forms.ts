import type { ActionResult } from '@/lib/actions/result'

// Shared by the auth forms (Client Components) and their Server Actions. No zod here, so the
// forms do not ship the validation library to the browser.

/** FormData field names of the auth forms. Field errors (failureFromZod) are keyed by them. */
export const AUTH_FORM_FIELDS = {
  email: 'email',
  password: 'password',
  confirmPassword: 'confirmPassword',
  returnTo: 'returnTo',
} as const

/** Password rules (passwordSchema). Supabase Auth enforces the same ones (supabase/config.jsonc). */
export const PASSWORD_MIN_LENGTH = 10

/** Shown under the new password fields. */
export const PASSWORD_HINT = `Al menos ${PASSWORD_MIN_LENGTH} caracteres, con letras y números.`

/**
 * State of the email forms (useActionState). React resets a `<form action>` after every submission,
 * so the action sends the typed email back and the form uses it as the default value. Passwords are
 * never sent back.
 */
export type AuthFormState = { email: string; result: ActionResult | null }

export const INITIAL_AUTH_FORM_STATE: AuthFormState = { email: '', result: null }

/** Longest email the form keeps (RFC 5321). */
const MAX_EMAIL_LENGTH = 254

/** The typed email, to put back in the field. */
export function typedEmail(form: FormData): string {
  const value = form.get(AUTH_FORM_FIELDS.email)
  return typeof value === 'string' ? value.trim().slice(0, MAX_EMAIL_LENGTH) : ''
}

/** Field errors of a failed result, keyed by AUTH_FORM_FIELDS. */
export function failedFields(result: ActionResult | null): Record<string, string> {
  return result && !result.ok ? (result.error.fields ?? {}) : {}
}
