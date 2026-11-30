'use server'

import { invalidateCarpools } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { userFromClient } from '@/lib/auth/session'
import { getTown } from '@/lib/data/towns'
import { publishDates } from '@/lib/domain/shared-rides'
import { isValidSlug } from '@/lib/domain/slug'
import { localParts, toIsoDate } from '@/lib/domain/time-zone'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { CARPOOL_WINDOW_DAYS, readCarpoolForm } from '@/lib/validation/carpool'
import { formText } from '@/lib/validation/form-data'
import { readRideIdForm, readSeatsForm } from '@/lib/validation/shared-ride'

const NOT_FOUND = 'No encontramos ese viaje entre los tuyos. Recargá la página.'

/** Any signed-in account can publish (spec "Carpools"); the owner comes from the session, never from the form. */
async function signedIn() {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', 'Tu sesión venció. Volvé a ingresar.')
  return { supabase, user }
}

/** One private trip, with every seat available. `town` is the slug of the page it was published from. */
export async function publishCarpool(_previous: ActionResult<{ id: string }> | null, form: FormData): Promise<ActionResult<{ id: string }>> {
  const context = await signedIn()
  if (isFailure(context)) return context
  const slug = formText(form, 'town')
  const town = isValidSlug(slug) ? await getTown(slug) : null
  if (!town) return failure('invalid', 'No encontramos el pueblo. Recargá la página.')

  const now = new Date()
  const today = toIsoDate(localParts(now, town.config.timeZone))
  const parsed = readCarpoolForm(form, {
    timeZone: town.config.timeZone,
    now,
    allowedDates: publishDates(today, CARPOOL_WINDOW_DAYS),
  })
  if (!parsed.success) return failureFromZod(parsed.error)

  const trip = parsed.data
  const { data, error } = await context.supabase
    .from('carpools')
    .insert({
      town_id: town.id,
      origin: trip.origin,
      destination: trip.destination,
      departs_at: trip.departsAt,
      total_seats: trip.totalSeats,
      available_seats: trip.totalSeats,
      contribution: trip.contribution,
      meeting_point: trip.meetingPoint,
      notes: trip.notes,
      contact_name: trip.contactName,
      contact_phone: trip.contactPhone,
    })
    .select('id')
    .single()
  if (error) return failureFromPostgres(error)

  invalidateCarpools(town.id)
  return success({ id: data.id })
}

/** The owner adjusts the available seats by hand; 0 shows "Completo". */
export async function updateCarpoolSeats(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await signedIn()
  if (isFailure(context)) return context
  const parsed = readSeatsForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { data, error } = await context.supabase
    .from('carpools')
    .update({ available_seats: parsed.data.availableSeats })
    .eq('id', parsed.data.rideId)
    .eq('user_id', context.user.id)
    .eq('status', 'published')
    .select('town_id')
  if (error) {
    // carpools_available_seats_range: between 0 and total_seats.
    if (error.code === '23514') return failure('invalid', 'No puede haber más lugares libres que lugares en total.')
    return failureFromPostgres(error)
  }
  const [row] = data
  if (!row) return failure('not-found', NOT_FOUND)

  invalidateCarpools(row.town_id)
  return success(undefined)
}

/** A cancelled trip disappears from the public list. */
export async function cancelCarpool(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await signedIn()
  if (isFailure(context)) return context
  const parsed = readRideIdForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { data, error } = await context.supabase
    .from('carpools')
    .update({ status: 'cancelled' })
    .eq('id', parsed.data.rideId)
    .eq('user_id', context.user.id)
    .eq('status', 'published')
    .select('town_id')
  if (error) return failureFromPostgres(error)
  const [row] = data
  if (!row) return failure('not-found', NOT_FOUND)

  invalidateCarpools(row.town_id)
  return success(undefined)
}
