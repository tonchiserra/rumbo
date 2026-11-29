'use server'

import { invalidateFares } from '@/lib/actions/invalidate'
import { failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { driverForAction } from '@/lib/auth/driver'
import { diffFares, readFaresForm } from '@/lib/validation/fares'

/** Own fare per destination (spec 8.3). An empty price deletes the own fare: the base fare shows again. */
export async function saveFares(
  _previous: ActionResult<{ changed: number }> | null,
  form: FormData,
): Promise<ActionResult<{ changed: number }>> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const { supabase, driverId, town } = context

  // The destinations come from the database, never from the form: only the town's ones are read.
  const destinations = await supabase.from('destinations').select('id').eq('town_id', town.id)
  if (destinations.error) return failureFromPostgres(destinations.error)
  const parsed = readFaresForm(
    form,
    destinations.data.map((destination) => destination.id),
  )
  if (!parsed.success) return failureFromZod(parsed.error)

  const current = await supabase.from('fares').select('destination_id, price, note').eq('driver_id', driverId)
  if (current.error) return failureFromPostgres(current.error)
  const { upserts, deletes } = diffFares(
    current.data.map((fare) => ({ destinationId: fare.destination_id, price: fare.price, note: fare.note })),
    parsed.data,
  )

  if (upserts.length > 0) {
    // fares_unique is (destination_id, driver_id); the touch_updated_at trigger only refreshes the rows written.
    const { error } = await supabase.from('fares').upsert(
      upserts.map((fare) => ({
        town_id: town.id,
        destination_id: fare.destinationId,
        driver_id: driverId,
        price: fare.price,
        note: fare.note,
      })),
      { onConflict: 'destination_id,driver_id' },
    )
    if (error) return failureFromPostgres(error)
  }
  if (deletes.length > 0) {
    const { error } = await supabase.from('fares').delete().eq('driver_id', driverId).in('destination_id', deletes)
    if (error) {
      // The upserts are already written: the public site must show them anyway.
      if (upserts.length > 0) invalidateFares(town.id)
      return failureFromPostgres(error)
    }
  }

  const changed = upserts.length + deletes.length
  if (changed > 0) invalidateFares(town.id)
  return success({ changed })
}
