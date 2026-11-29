'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { failureFromZod } from '@/lib/actions/result'
import { confirmRedirectUrl } from '@/lib/auth/confirm'
import { signUpResult } from '@/lib/auth/errors'
import { typedEmail, type AuthFormState } from '@/lib/auth/forms'
import { requestOrigin } from '@/lib/auth/origin'
import { REGISTRATION_PATH } from '@/lib/auth/return-path'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readSignUpForm } from '@/lib/validation/auth'

/**
 * Creates an email + password account (spec 9.1). Auth sends the confirmation email; its link comes
 * back to /auth/confirmar and then to /registro. Whether the email already had an account, the
 * answer is the same.
 */
export async function signUpWithEmail(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = typedEmail(form)
  const parsed = readSignUpForm(form)
  if (!parsed.success) return { email, result: failureFromZod(parsed.error) }

  const origin = requestOrigin(await headers())
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    // Without an origin Auth falls back to its Site URL.
    options: origin ? { emailRedirectTo: confirmRedirectUrl(origin, REGISTRATION_PATH) } : undefined,
  })
  // Only when "Confirm email" is off (never in our projects): the account is already signed in.
  if (!error && data.session) redirect(REGISTRATION_PATH)
  return { email: parsed.data.email, result: signUpResult(error) }
}
