import 'server-only'
import type { DutyShiftRecord } from '@/lib/domain/duty-grid'
import { toDutyShiftRecord } from './mappers'
import type { AdminSupabase, Read } from './query'

/**
 * Duty shifts between two dates (YYYY-MM-DD), straight from the table: unlike public_duty_shifts(),
 * it also returns the shifts of suspended drivers, so the grid can ask for them to be reassigned.
 */
export async function listDutyShiftRecords(
  supabase: AdminSupabase,
  townId: string,
  from: string,
  to: string,
): Promise<Read<DutyShiftRecord[]>> {
  const { data, error } = await supabase
    .from('duty_shifts')
    .select('date, period, driver_id')
    .eq('town_id', townId)
    .gte('date', from)
    .lte('date', to)
    .order('date')
  if (error) return { data: null, error }
  return { data: data.map(toDutyShiftRecord), error: null }
}
