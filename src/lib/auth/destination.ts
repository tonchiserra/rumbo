import 'server-only'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient, type ServerSupabaseClient } from '@/lib/supabase/server'
import { postSignInPath } from './return-path'
import { currentUser } from './session'

/** Where a just signed-in user goes (spec 6). Uses the caller's client: after a sign-in it is the one holding the new session. */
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

/** For /ingresar and /crear-cuenta: a signed-in user goes where a sign-in would take them (spec 6). Reads cookies: call it inside <Suspense>. */
export async function redirectIfSignedIn(returnTo: string | null): Promise<void> {
  const user = await currentUser()
  if (user) redirect(await resolveDestination(await createServerSupabaseClient(), user.id, returnTo))
}
