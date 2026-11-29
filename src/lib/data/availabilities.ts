import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { toAvailability } from './mappers'
import { tags } from './tags'
import type { Availability } from './types'

/**
 * Initial state of "Disponibles ahora". The client component corrects it with Realtime and
 * queries again when it connects, so a few minutes of cache go unnoticed.
 */
export async function listAvailabilities(townId: string): Promise<Availability[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag(tags.availabilities(townId))
  const { data, error } = await createPublicSupabaseClient()
    .from('availabilities')
    .select('driver_id, available_until')
    .eq('town_id', townId)
    .gt('available_until', new Date().toISOString())
  if (error) throw new Error(`Could not read the availabilities: ${error.message}`)
  return data.map(toAvailability)
}
