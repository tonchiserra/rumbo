import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { tags } from './tags'
import type { Service } from './types'

export async function listServices(): Promise<Service[]> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.services())
  const { data, error } = await createPublicSupabaseClient().from('services').select('slug, name').order('name')
  if (error) throw new Error(`Could not read the services: ${error.message}`)
  return data
}
