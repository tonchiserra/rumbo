import 'server-only'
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
