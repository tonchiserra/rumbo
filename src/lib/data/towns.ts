import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { notFound } from 'next/navigation'
import { isValidSlug } from '@/lib/domain/slug'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { TOWN_COLUMNS } from './columns'
import { toTown } from './mappers'
import { tags } from './tags'
import type { Town, TownOption } from './types'

export async function getTown(slug: string): Promise<Town | null> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.towns())
  const { data, error } = await createPublicSupabaseClient()
    .from('towns')
    .select(TOWN_COLUMNS)
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle()
  if (error) throw new Error(`Could not read the town: ${error.message}`)
  return data ? toTown(data) : null
}

export async function listTownSlugs(): Promise<string[]> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.towns())
  const { data, error } = await createPublicSupabaseClient().from('towns').select('slug').eq('active', true).order('slug')
  if (error) throw new Error(`Could not read the towns: ${error.message}`)
  return data.map((row) => row.slug)
}

/** The active towns for the town picker (Ajustes → Localidad), by name. */
export async function listTowns(): Promise<TownOption[]> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.towns())
  const { data, error } = await createPublicSupabaseClient()
    .from('towns')
    .select('slug, name, province')
    .eq('active', true)
    .order('name')
  if (error) throw new Error(`Could not read the towns: ${error.message}`)
  return data
}

/** For pages: validates the URL slug before querying and responds with 404 if the town does not exist. */
export async function getTownOrNotFound(slug: string): Promise<Town> {
  const town = isValidSlug(slug) ? await getTown(slug) : null
  if (!town) notFound()
  return town
}
