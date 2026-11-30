import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import type { ServerSupabaseClient } from '@/lib/supabase/server'
import { CARPOOL_SELECT } from './columns'
import { toPublicCarpool } from './mappers'
import { tags } from './tags'
import type { OwnCarpool, PublicCarpool } from './types'

/** Published, upcoming private trips of the town (RLS filters them when the cache is filled), by departure. */
export async function listCarpools(townId: string): Promise<PublicCarpool[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag(tags.carpools(townId))
  const { data, error } = await createPublicSupabaseClient()
    .from('carpools')
    .select(CARPOOL_SELECT)
    .eq('town_id', townId)
    .order('departs_at')
  if (error) throw new Error(`Could not read the carpools: ${error.message}`)
  return data.map(toPublicCarpool)
}

/** The signed-in user's trips in the town, upcoming and of the last week, newest first. Never cached. */
export async function listOwnCarpools(supabase: ServerSupabaseClient, userId: string, townId: string, since: Date): Promise<OwnCarpool[]> {
  const { data, error } = await supabase
    .from('carpools')
    .select(`${CARPOOL_SELECT}, status`)
    .eq('user_id', userId)
    .eq('town_id', townId)
    .gt('departs_at', since.toISOString())
    .order('departs_at')
  if (error) throw new Error(`Could not read your trips: ${error.message}`)
  return data.map((row) => ({ ...toPublicCarpool(row), status: row.status }))
}
