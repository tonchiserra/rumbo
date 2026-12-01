import { firstName } from './contact'

/** Same limits as the CHECKs of public.ride_requests. */
export const MAX_RIDE_REQUEST_PASSENGERS = 6
/** How long an open request waits for a driver (set by create_ride_request(), not by the app). */
export const RIDE_REQUEST_WAIT_MINUTES = 20

/** public.ride_request_status. "Expired" is not stored: it is an open request past `expires_at`. */
export type RideRequestStatus = 'open' | 'accepted' | 'cancelled'

/** What the passenger and the driver see: the stored status, plus "expired" by time. */
export type RideRequestState = 'searching' | 'accepted' | 'cancelled' | 'expired'

export function rideRequestState({ status, expiresAt }: { status: RideRequestStatus; expiresAt: string }, now: number): RideRequestState {
  if (status === 'accepted') return 'accepted'
  if (status === 'cancelled') return 'cancelled'
  return Date.parse(expiresAt) > now ? 'searching' : 'expired'
}

/** Outcome of public.accept_ride_request(). */
export const ACCEPT_OUTCOMES = ['accepted', 'taken', 'cancelled', 'expired', 'not-found', 'forbidden'] as const
export type AcceptOutcome = (typeof ACCEPT_OUTCOMES)[number]

export function isAcceptOutcome(value: unknown): value is AcceptOutcome {
  return typeof value === 'string' && (ACCEPT_OUTCOMES as readonly string[]).includes(value)
}

/** Why a driver could not take a request, in Spanish. `accepted` has no message: the card changes. */
export const ACCEPT_FAILURE_MESSAGES: Record<Exclude<AcceptOutcome, 'accepted'>, string> = {
  taken: 'Otro conductor lo tomó antes.',
  cancelled: 'El pasajero canceló el pedido.',
  expired: 'El pedido venció: pasaron más de 20 minutos.',
  'not-found': 'No encontramos ese pedido. Recargá la página.',
  forbidden: 'Vas a poder tomar pedidos cuando tu perfil esté publicado en el sitio.',
}

/** "1 pasajero", "3 pasajeros". */
export function passengersText(passengers: number): string {
  return passengers === 1 ? '1 pasajero' : `${passengers} pasajeros`
}

/** Whole minutes left until `expiresAt`, never below 0 (rounded up: 30 s left is "1 min"). */
export function minutesLeft(expiresAt: string, now: number): number {
  return Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 60_000))
}

/**
 * Realtime Broadcast topics (public): the database only says that a request changed (its id and
 * status), and the page reads again through the server with the session. See the migration
 * 20261130233000_ride_requests.sql.
 */
export function townRideRequestsTopic(townId: string): string {
  return `ride-requests:${townId}`
}

export function rideRequestTopic(requestId: string): string {
  return `ride-request:${requestId}`
}

/** The passenger writes to the driver who accepted: "Hola Ana, te escribo desde Rumbo por mi pedido de San Martín 450 a Hospital." */
export function passengerToDriverMessage({
  driverName,
  origin,
  destination,
  appName,
}: {
  driverName: string
  origin: string
  destination: string
  appName: string
}): string {
  return `Hola ${firstName(driverName)}, te escribo desde ${appName} por mi pedido de ${origin} a ${destination}.`
}

/** The driver writes to the passenger: "Hola Paula, soy Ana, de Rumbo. Tomé tu pedido de San Martín 450 a Hospital. Voy para allá." */
export function driverToPassengerMessage({
  passengerName,
  driverName,
  origin,
  destination,
  appName,
}: {
  passengerName: string
  driverName: string
  origin: string
  destination: string
  appName: string
}): string {
  return (
    `Hola ${firstName(passengerName)}, soy ${firstName(driverName)}, de ${appName}. ` +
    `Tomé tu pedido de ${origin} a ${destination}. Voy para allá.`
  )
}
