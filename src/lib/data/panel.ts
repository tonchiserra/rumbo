import 'server-only'
import type { Database } from '@/lib/supabase/database.types'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { OwnFare } from '@/lib/validation/fares'

// Dashboard reads: with the session (RLS shows the driver their own rows even when the profile is
// hidden or pending) and never cached. The public, cached reads stay in the other files of this folder.

/** available_until of the own availability, or null. The page compares it with the request time. */
export async function getOwnAvailability(driverId: string): Promise<string | null> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('availabilities').select('available_until').eq('driver_id', driverId).maybeSingle()
  if (error) throw new Error(`Could not read the own availability: ${error.message}`)
  return data?.available_until ?? null
}

export type OwnFareRow = OwnFare & { updatedAt: string }

/** The driver's own fares (not the town's base ones), visible to them even while the profile is hidden. */
export async function listOwnFares(driverId: string): Promise<OwnFareRow[]> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('fares').select('destination_id, price, note, updated_at').eq('driver_id', driverId)
  if (error) throw new Error(`Could not read the own fares: ${error.message}`)
  return data.map((row) => ({ destinationId: row.destination_id, price: row.price, note: row.note, updatedAt: row.updated_at }))
}

export type OwnSharedRide = {
  id: string
  origin: string
  destination: string
  departsAt: string
  totalSeats: number
  availableSeats: number
  pricePerPerson: number
  meetingPoint: string | null
  notes: string | null
  status: Database['public']['Enums']['ride_status']
}

/** The driver's rides that leave after `from` (ISO), both published and cancelled, from the nearest. */
export async function listOwnSharedRides(driverId: string, from: string): Promise<OwnSharedRide[]> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('shared_rides')
    .select('id, origin, destination, departs_at, total_seats, available_seats, price_per_person, meeting_point, notes, status')
    .eq('driver_id', driverId)
    .gt('departs_at', from)
    .order('departs_at')
    .limit(200)
  if (error) throw new Error(`Could not read the own shared rides: ${error.message}`)
  return data.map((row) => ({
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    departsAt: row.departs_at,
    totalSeats: row.total_seats,
    availableSeats: row.available_seats,
    pricePerPerson: row.price_per_person,
    meetingPoint: row.meeting_point,
    notes: row.notes,
    status: row.status,
  }))
}
