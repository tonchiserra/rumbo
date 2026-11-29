'use server'

import { redirect } from 'next/navigation'
import { invalidateVisibility } from '@/lib/actions/invalidate'
import { ERROR_MESSAGES, failure, failureFromPostgres, failureFromZod, type ActionResult } from '@/lib/actions/result'
import { PANEL_PATH } from '@/lib/auth/return-path'
import { userFromClient } from '@/lib/auth/session'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readClaimForm } from '@/lib/validation/claim'

// Not exported: a "use server" file only exports async functions.
const CLAIM_MESSAGES = {
  admin: 'Con la cuenta de administración no podés tomar un perfil de conductor.',
  tooManyAttempts: 'Hiciste demasiados intentos. Probá de nuevo en una hora.',
  invalid: 'La invitación no es válida, ya se usó o venció. Pedile una nueva a la administración.',
} as const

/**
 * Claims the profile created by the admin (spec 9.3). claim_invitation() records every attempt and
 * blocks after 10 failures in an hour (54000); an invalid token returns null instead of raising.
 * The token is never logged.
 */
export async function claimInvitation(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', ERROR_MESSAGES.unauthenticated)
  // The admin never uses the driver pages (spec 6): their account must not take a driver profile.
  if (user.role === 'admin') return failure('forbidden', CLAIM_MESSAGES.admin)

  const parsed = readClaimForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { data: driverId, error } = await supabase.rpc('claim_invitation', { p_token: parsed.data.token })
  if (error) {
    if (error.code === '54000') return failure('rate-limited', CLAIM_MESSAGES.tooManyAttempts)
    return failureFromPostgres(error)
  }
  if (!driverId) return failure('invalid', CLAIM_MESSAGES.invalid)

  // The driver is now visible: everything RLS shows by visibility changes in their town.
  const { data: driver, error: readError } = await supabase.from('drivers').select('town_id').eq('id', driverId).single()
  if (readError) console.error(`[reclamar] could not read the claimed driver ${driverId}: ${readError.message}`)
  else invalidateVisibility(driver.town_id, driverId)

  redirect(PANEL_PATH)
}
