'use server'

import { redirect } from 'next/navigation'
import { failureFromZod } from '@/lib/actions/result'
import { resolveDestination } from '@/lib/auth/destination'
import { signInFailure } from '@/lib/auth/errors'
import { AUTH_FORM_FIELDS, typedEmail, type AuthFormState } from '@/lib/auth/forms'
import { safeReturnPath } from '@/lib/auth/return-path'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readSignInForm } from '@/lib/validation/auth'

/**
 * Email + password sign-in (spec 9.1). The server client writes the httpOnly session cookies, then
 * the user goes where spec 6 says (admin, dashboard or /registro), or back to a safe ?volver=.
 */
export async function signInWithEmail(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = typedEmail(form)
  const parsed = readSignInForm(form)
  if (!parsed.success) return { email, result: failureFromZod(parsed.error) }

  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { email, result: signInFailure(error) }

  const returnTo = safeReturnPath(form.get(AUTH_FORM_FIELDS.returnTo))
  redirect(await resolveDestination(supabase, data.user.id, returnTo))
}
