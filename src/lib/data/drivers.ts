import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { DRIVER_SELECT } from './columns'
import { toPublicDriver } from './mappers'
import { tags } from './tags'
import type { PublicDriver } from './types'

/** Active and visible drivers of the town (RLS filters them), sorted by name. */
export async function listDrivers(townId: string): Promise<PublicDriver[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.drivers(townId))
  const { data, error } = await createPublicSupabaseClient()
    .from('drivers')
    .select(DRIVER_SELECT)
    .eq('town_id', townId)
    .order('name')
  if (error) throw new Error(`Could not read the drivers: ${error.message}`)
  return data.map(toPublicDriver)
}

export async function getDriver(townId: string, slug: string): Promise<PublicDriver | null> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.drivers(townId))
  const { data, error } = await createPublicSupabaseClient()
    .from('drivers')
    .select(DRIVER_SELECT)
    .eq('town_id', townId)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw new Error(`Could not read the driver: ${error.message}`)
  if (!data) return null
  cacheTag(tags.driver(data.id))
  return toPublicDriver(data)
}
