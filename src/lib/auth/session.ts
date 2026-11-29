import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { connection } from 'next/server'
import { cache } from 'react'
import { createServerSupabaseClient, type ServerSupabaseClient } from '@/lib/supabase/server'
import { signInPath } from './return-path'

export type Role = 'driver' | 'admin' // public.user_role
export type User = { id: string; email: string | null; role: Role }

/**
 * Verified user of a session client: getClaims() checks the JWT (never getSession()), and the role
 * comes from public.profiles, never from user_metadata (spec 9.2). Server Actions call it with
 * their own client so a token refresh is written once.
 */
export async function userFromClient(supabase: ServerSupabaseClient): Promise<User | null> {
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data) return null
  const { sub, email } = data.claims
  const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', sub).maybeSingle()
  if (profileError) throw new Error(`Could not read the profile: ${profileError.message}`)
  if (!profile) return null
  return { id: sub, email: typeof email === 'string' ? email : null, role: profile.role }
}

// React's cache dedupes within one render (layout + page). In Server Actions it does nothing.
const cachedCurrentUser = cache(async () => {
  // supabase-js reads the clock (Date.now()) to check the session's expiry. Cookies alone still
  // allow a runtime prerender, where Cache Components rejects the clock; connection() renders the
  // session part at request time only.
  await connection()
  return userFromClient(await createServerSupabaseClient())
})

/** null when there is no valid session. */
export async function currentUser(): Promise<User | null> {
  return cachedCurrentUser()
}

/** No session: redirect('/ingresar?volver=<path>'). */
export async function requireUser(returnTo: string): Promise<User> {
  const user = await currentUser()
  if (!user) redirect(signInPath(returnTo))
  return user
}

/** No session: redirect to /ingresar. Signed in but not admin: notFound(). */
export async function requireAdmin(returnTo: string): Promise<User> {
  const user = await requireUser(returnTo)
  if (user.role !== 'admin') notFound()
  return user
}
