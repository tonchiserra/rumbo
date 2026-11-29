import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { SHARED_RIDE_SELECT } from './columns'
import { toPublicSharedRide } from './mappers'
import { tags } from './tags'
import type { PublicSharedRide } from './types'

/**
 * Published, future rides of visible drivers (RLS filters them when the cache is filled).
 * Since the cache may hold rides that already left, the screen filters again with the current time.
 */
export async function listSharedRides(townId: string): Promise<PublicSharedRide[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.sharedRides(townId))
  const { data, error } = await createPublicSupabaseClient()
    .from('shared_rides')
    .select(SHARED_RIDE_SELECT)
    .eq('town_id', townId)
    .order('departs_at')
    .limit(100)
  if (error) throw new Error(`Could not read the shared rides: ${error.message}`)
  return data.map(toPublicSharedRide)
}
