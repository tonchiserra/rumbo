import 'server-only'
import { requireAdmin, type User } from '@/lib/auth/session'
import { DEFAULT_TOWN } from '@/lib/config/app'
import { getTownOrNotFound } from '@/lib/data/towns'
import type { Town } from '@/lib/data/types'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { AdminSupabase } from './query'

export type AdminContext = { user: User; supabase: AdminSupabase; town: Town }

/**
 * First line of every admin page and Server Action (spec 5: authorization is checked again on top of RLS).
 * No session: requireAdmin redirects to /ingresar. Signed in but not admin: notFound().
 * Never call it inside try/catch: both are thrown on purpose.
 * The MVP manages a single town (decision 4); Server Actions never take the town from the client.
 */
export async function adminContext(returnTo: string): Promise<AdminContext> {
  const user = await requireAdmin(returnTo)
  const [supabase, town] = await Promise.all([createServerSupabaseClient(), getTownOrNotFound(DEFAULT_TOWN)])
  return { user, supabase, town }
}
