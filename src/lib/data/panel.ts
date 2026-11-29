import 'server-only'
import { createServerSupabaseClient } from '@/lib/supabase/server'

// Dashboard reads: with the session (RLS shows the driver their own rows even when the profile is
// hidden or pending) and never cached. The public, cached reads stay in the other files of this folder.

/** available_until of the own availability, or null. The page compares it with the request time. */
export async function getOwnAvailability(driverId: string): Promise<string | null> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('availabilities').select('available_until').eq('driver_id', driverId).maybeSingle()
  if (error) throw new Error(`Could not read the own availability: ${error.message}`)
  return data?.available_until ?? null
}
