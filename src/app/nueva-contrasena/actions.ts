'use server'

import { redirect } from 'next/navigation'
import { ERROR_MESSAGES, failure, failureFromZod, type ActionResult } from '@/lib/actions/result'
import { resolveDestination } from '@/lib/auth/destination'
import { passwordUpdateFailure } from '@/lib/auth/errors'
import { userFromClient } from '@/lib/auth/session'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readNewPasswordForm } from '@/lib/validation/auth'

/**
 * Sets a new password for the signed-in user (usually just after the recovery link signed them in),
 * then sends them where a sign-in would (spec 6).
 */
export async function updatePassword(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', ERROR_MESSAGES.unauthenticated)

  const parsed = readNewPasswordForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return passwordUpdateFailure(error)

  redirect(await resolveDestination(supabase, user.id, null))
}
