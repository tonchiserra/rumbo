'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { failureFromZod } from '@/lib/actions/result'
import { confirmRedirectUrl } from '@/lib/auth/confirm'
import { signUpResult } from '@/lib/auth/errors'
import { AUTH_FORM_FIELDS, typedEmail, type AuthFormState } from '@/lib/auth/forms'
import { requestOrigin } from '@/lib/auth/origin'
import { REGISTRATION_PATH, safeReturnPath } from '@/lib/auth/return-path'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readSignUpForm } from '@/lib/validation/auth'

/**
 * Creates an email + password account (spec 9.1). Auth sends the confirmation email; its link comes
 * back to /auth/confirmar and then to the safe return path of the form (`?volver=`, for example the
 * invitation at /reclamar/<token>) or to /registro. Whether the email already had an account, the
 * answer is the same.
 *
 * The return path travels inside the link Auth emails to this same address. For an invitation that
 * puts the token in the email: accepted, because it is single-use, expires, and claiming it needs a
 * session and is rate-limited.
 */
export async function signUpWithEmail(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = typedEmail(form)
  const parsed = readSignUpForm(form)
  if (!parsed.success) return { email, result: failureFromZod(parsed.error) }

  // Checked again: the hidden field comes from the browser.
  const next = safeReturnPath(form.get(AUTH_FORM_FIELDS.returnTo)) ?? REGISTRATION_PATH
  const origin = requestOrigin(await headers())
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    // Without an origin Auth falls back to its Site URL.
    options: origin ? { emailRedirectTo: confirmRedirectUrl(origin, next) } : undefined,
  })
  // Only when "Confirm email" is off (never in our projects): the account is already signed in.
  if (!error && data.session) redirect(next)
  return { email: parsed.data.email, result: signUpResult(error) }
}
