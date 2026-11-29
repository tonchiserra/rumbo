import 'server-only'
import { toAdminDestinations, type AdminDestination } from './mappers'
import type { AdminSupabase, Read } from './query'

/** Destinations in their order, with the town's base fare of each one (fares with driver_id null). */
export async function listAdminDestinations(supabase: AdminSupabase, townId: string): Promise<Read<AdminDestination[]>> {
  const [destinations, fares] = await Promise.all([
    supabase.from('destinations').select('id, name, sort_order').eq('town_id', townId).order('sort_order').order('name'),
    supabase.from('fares').select('destination_id, price, updated_at').eq('town_id', townId).is('driver_id', null),
  ])
  if (destinations.error) return { data: null, error: destinations.error }
  if (fares.error) return { data: null, error: fares.error }
  return { data: toAdminDestinations(destinations.data, fares.data), error: null }
}
