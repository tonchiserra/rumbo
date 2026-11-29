import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { toPublicDutyShift } from './mappers'
import { tags } from './tags'
import type { PublicDutyShift } from './types'

/**
 * Shifts between two dates (YYYY-MM-DD, at most 62 days) through public_duty_shifts(): includes the name and
 * phone of the driver on duty even when their profile is not visible (spec 8.5).
 */
export async function getDutyShifts(
  town: { id: string; slug: string },
  from: string,
  to: string,
): Promise<PublicDutyShift[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.dutyShifts(town.id))
  const { data, error } = await createPublicSupabaseClient().rpc('public_duty_shifts', {
    p_town_slug: town.slug,
    p_from: from,
    p_to: to,
  })
  if (error) throw new Error(`Could not read the duty shifts: ${error.message}`)
  return data.map(toPublicDutyShift)
}
