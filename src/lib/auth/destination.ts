import 'server-only'
import type { ServerSupabaseClient } from '@/lib/supabase/server'
import { postSignInPath } from './return-path'

/** Where a just signed-in user goes (spec 6). Uses the caller's client: in the OAuth callback it is the one holding the new session. */
export async function resolveDestination(
  supabase: ServerSupabaseClient,
  userId: string,
  returnTo: string | null,
): Promise<string> {
  const [profile, driver] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', userId).maybeSingle(),
    supabase.from('drivers').select('id').eq('user_id', userId).maybeSingle(),
  ])
  if (profile.error) throw new Error(`Could not read the profile: ${profile.error.message}`)
  if (driver.error) throw new Error(`Could not read the driver: ${driver.error.message}`)
  return postSignInPath({ role: profile.data?.role ?? 'driver', hasDriver: driver.data !== null, returnTo })
}
