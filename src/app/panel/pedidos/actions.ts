'use server'

import { refresh } from 'next/cache'
import { ERROR_MESSAGES, failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult, type ErrorCode } from '@/lib/actions/result'
import { canBeAvailable, driverForAction } from '@/lib/auth/driver'
import { ACCEPT_FAILURE_MESSAGES, isAcceptOutcome, type AcceptOutcome } from '@/lib/domain/ride-requests'
import { readRideRequestIdForm } from '@/lib/validation/ride-request'

const FAILURE_CODES: Record<Exclude<AcceptOutcome, 'accepted'>, ErrorCode> = {
  taken: 'conflict',
  cancelled: 'conflict',
  expired: 'conflict',
  'not-found': 'not-found',
  forbidden: 'forbidden',
}

/**
 * The driver takes an open request of their town (spec "Ride requests"). accept_ride_request()
 * decides in one UPDATE, so when two drivers tap at once only the first gets it. Either way the
 * page refreshes: the request moves to "Aceptados por vos" or leaves the list.
 */
export async function acceptRideRequest(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  if (!canBeAvailable(context)) return failure('forbidden', ACCEPT_FAILURE_MESSAGES.forbidden)
  const parsed = readRideRequestIdForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { data, error } = await context.supabase.rpc('accept_ride_request', { p_request_id: parsed.data.requestId })
  if (error) return failureFromPostgres(error)
  if (!isAcceptOutcome(data)) {
    console.error(`[action] unexpected accept_ride_request outcome: ${String(data)}`)
    return failure('internal', ERROR_MESSAGES.internal)
  }

  refresh()
  if (data !== 'accepted') return failure(FAILURE_CODES[data], ACCEPT_FAILURE_MESSAGES[data])
  return success(undefined)
}
