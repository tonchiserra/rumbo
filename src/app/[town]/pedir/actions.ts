'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'
import { failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { userFromClient } from '@/lib/auth/session'
import { getOpenOwnRideRequest, getOwnRideRequestSnapshot } from '@/lib/data/ride-requests'
import { firstName } from '@/lib/domain/contact'
import { rideRequestState, type RideRequestState } from '@/lib/domain/ride-requests'
import { getTown } from '@/lib/data/towns'
import { isValidSlug } from '@/lib/domain/slug'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { isRideRequestId, readRideRequestForm, readRideRequestIdForm } from '@/lib/validation/ride-request'
import { formText } from '@/lib/validation/form-data'

/** Any signed-in account can request a ride (spec "Ride requests"); the passenger comes from the session. */
async function signedIn() {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', 'Tu sesión venció. Volvé a ingresar.')
  return { supabase, user }
}

/**
 * Sends the request to the drivers of the town (`town` is the slug of the page) and opens its page,
 * where the passenger waits for a driver. With a request already open it opens that one instead.
 */
export async function requestRide(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await signedIn()
  if (isFailure(context)) return context
  const slug = formText(form, 'town')
  const town = isValidSlug(slug) ? await getTown(slug) : null
  if (!town) return failure('invalid', 'No encontramos el pueblo. Recargá la página.')

  const parsed = readRideRequestForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)
  const request = parsed.data

  const { data, error } = await context.supabase.rpc('create_ride_request', {
    p_town_id: town.id,
    p_origin: request.origin,
    p_destination: request.destination,
    p_passengers: request.passengers,
    p_notes: request.notes ?? '',
    p_contact_name: request.contactName,
    p_contact_phone: request.contactPhone,
  })
  if (error) {
    if (error.code === '23505') {
      const open = await getOpenOwnRideRequest(context.supabase, context.user.id)
      if (open) redirect(`/${open.townSlug}/pedir/${open.id}`)
    }
    if (error.code === '54000') {
      return failure('rate-limited', 'Hiciste muchos pedidos en la última hora. Esperá un rato o llamá a quien está de guardia.')
    }
    return failureFromPostgres(error)
  }

  redirect(`/${town.slug}/pedir/${data}`)
}

/** The passenger cancels: while it is searching, or after a driver accepted (to let them know). */
export async function cancelRideRequest(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await signedIn()
  if (isFailure(context)) return context
  const parsed = readRideRequestIdForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { data, error } = await context.supabase
    .from('ride_requests')
    .update({ status: 'cancelled' })
    .eq('id', parsed.data.requestId)
    .eq('user_id', context.user.id)
    .neq('status', 'cancelled')
    .select('id')
  if (error) return failureFromPostgres(error)
  if (data.length === 0) return failure('not-found', 'No encontramos ese pedido entre los tuyos. Recargá la página.')

  refresh()
  return success(undefined)
}

export type RideRequestStatusSummary = {
  state: RideRequestState
  destination: string
  /** First name of the driver who accepted. */
  driverName: string | null
  expiresAt: string
}

/**
 * Read-only: the state of one of the passenger's own requests, for the popup that follows it on every
 * screen (public pages never read the session, so the popup asks here, and again on each Broadcast
 * event). null when it is not theirs, does not exist or there is no session.
 */
export async function getRideRequestStatus(requestId: string): Promise<RideRequestStatusSummary | null> {
  if (typeof requestId !== 'string' || !isRideRequestId(requestId)) return null
  const context = await signedIn()
  if (isFailure(context)) return null
  const snapshot = await getOwnRideRequestSnapshot(context.supabase, { userId: context.user.id, requestId })
  if (!snapshot) return null
  return {
    state: rideRequestState(snapshot, Date.now()),
    destination: snapshot.destination,
    driverName: snapshot.driverName ? firstName(snapshot.driverName) : null,
    expiresAt: snapshot.expiresAt,
  }
}
