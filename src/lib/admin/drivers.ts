import 'server-only'
import { toAdminDriver, toDriverState, type AdminDriver, type DriverStateRecord } from './mappers'
import type { AdminSupabase, Read } from './query'

const ADMIN_DRIVER_COLUMNS =
  'id, slug, name, phone, whatsapp, vehicle_make, vehicle_model, vehicle_color, vehicle_seats, status, visible, source, consented_at, user_id, created_at, invitations(expires_at, used_at)' as const

/** Every driver of the town, whatever their status: the admin manages all of them (spec 9.2). */
export async function listAdminDrivers(supabase: AdminSupabase, townId: string, now: Date): Promise<Read<AdminDriver[]>> {
  const { data, error } = await supabase.from('drivers').select(ADMIN_DRIVER_COLUMNS).eq('town_id', townId).order('name')
  if (error) return { data: null, error }
  return { data: data.map((row) => toAdminDriver(row, now)), error: null }
}

/** The pending signups counter of the navigation (spec 9.4 B). */
export async function countPendingDrivers(supabase: AdminSupabase, townId: string): Promise<Read<number>> {
  const { count, error } = await supabase
    .from('drivers')
    .select('id', { count: 'exact', head: true })
    .eq('town_id', townId)
    .eq('status', 'pending')
  if (error) return { data: null, error }
  return { data: count ?? 0, error: null }
}

/** The driver as it is now, to check that an action still applies (availableDriverActions). */
export async function getDriverState(supabase: AdminSupabase, driverId: string): Promise<Read<DriverStateRecord | null>> {
  const { data, error } = await supabase
    .from('drivers')
    .select('id, town_id, name, status, visible, consented_at, user_id')
    .eq('id', driverId)
    .maybeSingle()
  if (error) return { data: null, error }
  return { data: data ? toDriverState(data) : null, error: null }
}

/** Drivers who can be assigned to a duty shift. */
export async function listActiveDriverIds(supabase: AdminSupabase, townId: string): Promise<Read<string[]>> {
  const { data, error } = await supabase.from('drivers').select('id').eq('town_id', townId).eq('status', 'active')
  if (error) return { data: null, error }
  return { data: data.map((row) => row.id), error: null }
}
