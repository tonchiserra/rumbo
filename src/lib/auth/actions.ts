'use server'

import { redirect } from 'next/navigation'
import { DEFAULT_TOWN } from '@/lib/config/app'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/** Signs out this device only (scope "local") and goes back to the public site. Shared by /panel and /admin. */
export async function signOut(): Promise<void> {
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  // A local sign-out clears the cookies even when Auth cannot be reached; only log it.
  if (error) console.error(`[auth] sign-out reported: ${error.code ?? error.message}`)
  // Straight to the town, not '/': a Server Action renders its redirect target in the same response,
  // following the next.config redirect of '/' on the server, so the browser would stay on '/'.
  redirect(`/${DEFAULT_TOWN}`)
}
