import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { toFare } from './mappers'
import { tags } from './tags'
import type { TownFares } from './types'

/** Sorted destinations and every visible fare of the town: the base fares and those of visible drivers (RLS). */
export async function getFares(townId: string): Promise<TownFares> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.fares(townId))
  const client = createPublicSupabaseClient()
  const [destinations, fares] = await Promise.all([
    client.from('destinations').select('id, name').eq('town_id', townId).order('sort_order').order('name'),
    client.from('fares').select('destination_id, driver_id, price, updated_at').eq('town_id', townId),
  ])
  if (destinations.error) throw new Error(`Could not read the destinations: ${destinations.error.message}`)
  if (fares.error) throw new Error(`Could not read the fares: ${fares.error.message}`)
  return { destinations: destinations.data, fares: fares.data.map(toFare) }
}
