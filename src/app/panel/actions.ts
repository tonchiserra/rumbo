'use server'

import { invalidateAvailability } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { canBeAvailable, driverForAction } from '@/lib/auth/driver'
import { computeAvailableUntil } from '@/lib/domain/availability'
import { readAvailabilityForm } from '@/lib/validation/availability'

/** "Estoy disponible" for 1 h, 2 h, 4 h or until the shift change, or "Ya no estoy disponible" (spec 8.2). */
export async function updateAvailability(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  if (!canBeAvailable(context)) {
    return failure('forbidden', 'Vas a poder marcarte disponible cuando tu perfil esté publicado.')
  }

  const parsed = readAvailabilityForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { supabase, driverId, town } = context
  const { error } =
    parsed.data === 'off'
      ? await supabase.from('availabilities').delete().eq('driver_id', driverId)
      : await supabase.from('availabilities').upsert(
          {
            driver_id: driverId,
            town_id: town.id,
            available_until: computeAvailableUntil(parsed.data, new Date(), town.config).toISOString(),
          },
          { onConflict: 'driver_id' },
        )
  if (error) return failureFromPostgres(error)

  invalidateAvailability(town.id)
  return success(undefined)
}
