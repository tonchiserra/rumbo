import 'server-only'
import { cache } from 'react'
import { vehicleText } from '@/lib/domain/format'
import type { RideRequestStatus } from '@/lib/domain/ride-requests'
import { createServerSupabaseClient, type ServerSupabaseClient } from '@/lib/supabase/server'

// Ride requests (spec "Ride requests"): always with the session client and never cached. RLS lets
// the passenger read their own requests and contact, and the driver who accepted read that request
// and its contact; the open requests reach drivers only through open_ride_requests().

/** The driver who accepted, as the passenger sees them (public columns of an active, visible driver). */
export type RideRequestDriver = {
  id: string
  slug: string
  name: string
  photoPath: string | null
  phone: string
  whatsapp: string | null
  vehicle: string | null
}

/** The passenger's view of their request. `driver` is null until accepted (or if RLS hides them later). */
export type PassengerRideRequest = {
  id: string
  origin: string
  destination: string
  passengers: number
  notes: string | null
  status: RideRequestStatus
  expiresAt: string
  acceptedAt: string | null
  createdAt: string
  driver: RideRequestDriver | null
}

/** What a driver sees before accepting: no account, no contact. */
export type OpenRideRequest = {
  id: string
  origin: string
  destination: string
  passengers: number
  notes: string | null
  createdAt: string
  expiresAt: string
}

/** A request the driver accepted, with the passenger's contact. */
export type AcceptedRideRequest = {
  id: string
  origin: string
  destination: string
  passengers: number
  notes: string | null
  status: RideRequestStatus
  acceptedAt: string
  contact: { name: string; phone: string } | null
}

export type RideRequestContact = { name: string; phone: string }

const PASSENGER_SELECT =
  'id, origin, destination, passengers, notes, status, expires_at, accepted_at, created_at, drivers!ride_requests_driver_fk(id, slug, name, photo_path, phone, whatsapp, vehicle_make, vehicle_model, vehicle_color, vehicle_seats)' as const

/** One of the passenger's own requests in the town, or null (someone else's, another town, or none). */
export async function getOwnRideRequest(
  supabase: ServerSupabaseClient,
  { userId, townId, requestId }: { userId: string; townId: string; requestId: string },
): Promise<PassengerRideRequest | null> {
  const { data, error } = await supabase
    .from('ride_requests')
    .select(PASSENGER_SELECT)
    .eq('id', requestId)
    .eq('user_id', userId)
    .eq('town_id', townId)
    .maybeSingle()
  if (error) throw new Error(`Could not read the ride request: ${error.message}`)
  if (!data) return null
  const driver = data.drivers
  return {
    id: data.id,
    origin: data.origin,
    destination: data.destination,
    passengers: data.passengers,
    notes: data.notes,
    status: data.status,
    expiresAt: data.expires_at,
    acceptedAt: data.accepted_at,
    createdAt: data.created_at,
    driver: driver
      ? {
          id: driver.id,
          slug: driver.slug,
          name: driver.name,
          photoPath: driver.photo_path,
          phone: driver.phone,
          whatsapp: driver.whatsapp,
          vehicle: vehicleText({
            make: driver.vehicle_make,
            model: driver.vehicle_model,
            color: driver.vehicle_color,
            seats: driver.vehicle_seats,
          }),
        }
      : null,
  }
}

/** Just enough of one of the passenger's own requests for the popup that follows it on every screen. */
export type RideRequestSnapshot = {
  status: RideRequestStatus
  expiresAt: string
  destination: string
  townSlug: string
  /** The driver who accepted, if RLS still shows them. */
  driverName: string | null
}

export async function getOwnRideRequestSnapshot(
  supabase: ServerSupabaseClient,
  { userId, requestId }: { userId: string; requestId: string },
): Promise<RideRequestSnapshot | null> {
  const { data, error } = await supabase
    .from('ride_requests')
    .select('status, expires_at, destination, towns(slug), drivers!ride_requests_driver_fk(name)')
    .eq('id', requestId)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new Error(`Could not read the ride request: ${error.message}`)
  if (!data?.towns) return null
  return {
    status: data.status,
    expiresAt: data.expires_at,
    destination: data.destination,
    townSlug: data.towns.slug,
    driverName: data.drivers?.name ?? null,
  }
}

/** The passenger's latest request in the town since `since`, to resume it or to start the next one from it. */
export async function getLatestOwnRideRequest(
  supabase: ServerSupabaseClient,
  { userId, townId, since }: { userId: string; townId: string; since: Date },
): Promise<{ id: string; origin: string; destination: string; status: RideRequestStatus; expiresAt: string } | null> {
  const { data, error } = await supabase
    .from('ride_requests')
    .select('id, origin, destination, status, expires_at')
    .eq('user_id', userId)
    .eq('town_id', townId)
    .gt('created_at', since.toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`Could not read the latest ride request: ${error.message}`)
  return data ? { id: data.id, origin: data.origin, destination: data.destination, status: data.status, expiresAt: data.expires_at } : null
}

/** The id of the account's open, unexpired request (in any town), if there is one. */
export async function getOpenOwnRideRequest(
  supabase: ServerSupabaseClient,
  userId: string,
): Promise<{ id: string; townSlug: string } | null> {
  const { data, error } = await supabase
    .from('ride_requests')
    .select('id, towns(slug)')
    .eq('user_id', userId)
    .eq('status', 'open')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`Could not read the open ride request: ${error.message}`)
  return data?.towns ? { id: data.id, townSlug: data.towns.slug } : null
}

/** The contact of the account's last request, so the next one starts filled in. */
export async function getLastRideRequestContact(supabase: ServerSupabaseClient, userId: string): Promise<RideRequestContact | null> {
  const { data, error } = await supabase
    .from('ride_requests')
    .select('ride_request_contacts(name, phone)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`Could not read the last ride request contact: ${error.message}`)
  return data?.ride_request_contacts ?? null
}

/** The open requests of the driver's town (empty unless they are active and visible), oldest first. */
export async function listOpenRideRequests(supabase: ServerSupabaseClient): Promise<OpenRideRequest[]> {
  const { data, error } = await supabase.rpc('open_ride_requests')
  if (error) throw new Error(`Could not read the open ride requests: ${error.message}`)
  return data.map((row) => ({
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    passengers: row.passengers,
    notes: row.notes,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  }))
}

/** listOpenRideRequests for the session, once per render: the panel layout (alerts) and the requests page share it. */
export const getSessionOpenRideRequests = cache(async (): Promise<OpenRideRequest[]> => listOpenRideRequests(await createServerSupabaseClient()))

/** The requests this driver accepted since `since`, newest first, with the passenger's contact. */
export async function listAcceptedRideRequests(
  supabase: ServerSupabaseClient,
  { driverId, since }: { driverId: string; since: Date },
): Promise<AcceptedRideRequest[]> {
  const { data, error } = await supabase
    .from('ride_requests')
    .select('id, origin, destination, passengers, notes, status, accepted_at, ride_request_contacts(name, phone)')
    .eq('driver_id', driverId)
    .gt('accepted_at', since.toISOString())
    .order('accepted_at', { ascending: false })
  if (error) throw new Error(`Could not read the accepted ride requests: ${error.message}`)
  return data.flatMap((row) =>
    row.accepted_at
      ? [
          {
            id: row.id,
            origin: row.origin,
            destination: row.destination,
            passengers: row.passengers,
            notes: row.notes,
            status: row.status,
            acceptedAt: row.accepted_at,
            contact: row.ride_request_contacts,
          },
        ]
      : [],
  )
}
