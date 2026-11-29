'use server'

import { headers } from 'next/headers'
import { failureFromZod, success } from '@/lib/actions/result'
import { confirmRedirectUrl } from '@/lib/auth/confirm'
import { typedEmail, type AuthFormState } from '@/lib/auth/forms'
import { requestOrigin } from '@/lib/auth/origin'
import { NEW_PASSWORD_PATH } from '@/lib/auth/return-path'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readPasswordResetForm } from '@/lib/validation/auth'

/**
 * Sends the password recovery email. The answer is always the same, whether the email has an
 * account or not, and even when Auth refuses to send (a per-address rate limit would otherwise
 * tell that the address has an account). Failures are only logged.
 */
export async function requestPasswordReset(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = typedEmail(form)
  const parsed = readPasswordResetForm(form)
  if (!parsed.success) return { email, result: failureFromZod(parsed.error) }

  const origin = requestOrigin(await headers())
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    origin ? { redirectTo: confirmRedirectUrl(origin, NEW_PASSWORD_PATH) } : undefined,
  )
  if (error) console.error(`[auth] could not send the recovery email: ${error.code ?? `status ${error.status ?? 'unknown'}`}`)
  return { email: parsed.data.email, result: success(undefined) }
}
