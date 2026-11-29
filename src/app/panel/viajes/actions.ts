'use server'

import { invalidateSharedRides } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { driverForAction } from '@/lib/auth/driver'
import { publishDates } from '@/lib/domain/shared-rides'
import { localParts, toIsoDate } from '@/lib/domain/time-zone'
import { readRideIdForm, readSeatsForm, readSharedRideForm } from '@/lib/validation/shared-ride'

const NOT_FOUND = 'No encontramos ese viaje entre los tuyos. Recargá la página.'

/** One row per chosen date (spec 8.4), with every seat available. */
export async function publishRides(
  _previous: ActionResult<{ ids: string[] }> | null,
  form: FormData,
): Promise<ActionResult<{ ids: string[] }>> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const { supabase, driverId, town } = context

  const now = new Date()
  const today = toIsoDate(localParts(now, town.config.timeZone))
  const parsed = readSharedRideForm(form, { timeZone: town.config.timeZone, now, allowedDates: publishDates(today) })
  if (!parsed.success) return failureFromZod(parsed.error)

  const { data, error } = await supabase
    .from('shared_rides')
    .insert(
      parsed.data.map((ride) => ({
        town_id: town.id,
        driver_id: driverId,
        origin: ride.origin,
        destination: ride.destination,
        departs_at: ride.departsAt,
        total_seats: ride.totalSeats,
        available_seats: ride.totalSeats,
        price_per_person: ride.pricePerPerson,
        meeting_point: ride.meetingPoint,
        notes: ride.notes,
      })),
    )
    .select('id')
  if (error) return failureFromPostgres(error)

  invalidateSharedRides(town.id)
  return success({ ids: data.map((row) => row.id) })
}

/**
 * The driver adjusts the available seats by hand (spec 8.4). 0 shows "Completo".
 * Only the ride id comes from the client: ownership comes from the session (driver_id filter, plus RLS).
 */
export async function updateSeats(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const parsed = readSeatsForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { supabase, driverId, town } = context
  const { data, error } = await supabase
    .from('shared_rides')
    .update({ available_seats: parsed.data.availableSeats })
    .eq('id', parsed.data.rideId)
    .eq('driver_id', driverId)
    .eq('status', 'published')
    .select('id')
  if (error) {
    // shared_rides_available_seats_range: between 0 and total_seats.
    if (error.code === '23514') return failure('invalid', 'No puede haber más lugares libres que lugares en total.')
    return failureFromPostgres(error)
  }
  // .select('id') tells "not yours, or already cancelled" apart from a success.
  if (data.length === 0) return failure('not-found', NOT_FOUND)

  invalidateSharedRides(town.id)
  return success(undefined)
}

/** Cancelled rides disappear from the public site (spec 8.4: published and upcoming only). */
export async function cancelRide(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const parsed = readRideIdForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { supabase, driverId, town } = context
  const { data, error } = await supabase
    .from('shared_rides')
    .update({ status: 'cancelled' })
    .eq('id', parsed.data.rideId)
    .eq('driver_id', driverId)
    .eq('status', 'published')
    .select('id')
  if (error) return failureFromPostgres(error)
  if (data.length === 0) return failure('not-found', NOT_FOUND)

  invalidateSharedRides(town.id)
  return success(undefined)
}
