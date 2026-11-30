import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { tags } from './tags'
import type { RatingSummary } from './types'

/**
 * Rating summary of each active, visible driver of the town that has ratings, by driver id.
 * Drivers without ratings are missing. Until stage 2 (passenger accounts) only the development
 * seed loads ratings, so production returns nothing and shows no stars.
 */
export async function getRatingSummaries(townId: string): Promise<Record<string, RatingSummary>> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.ratings(townId), tags.drivers(townId))
  const { data, error } = await createPublicSupabaseClient().rpc('driver_rating_summaries', { p_town_id: townId })
  if (error) throw new Error(`Could not read the ratings: ${error.message}`)
  return Object.fromEntries(
    data.map((row) => [row.driver_id, { average: Number(row.average_score), count: row.rating_count }]),
  )
}
