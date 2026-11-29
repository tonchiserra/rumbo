import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { publicEnv } from '@/lib/env'
import type { Database } from './database.types'

/**
 * Client with the user's session (cookies). For /panel, /admin and Server Actions.
 * Do not use it inside 'use cache': cookies() is not allowed there.
 * To verify the user on the server use `auth.getClaims()`, never `getSession()`.
 */
export async function createServerSupabaseClient() {
  const env = publicEnv()
  const cookieStore = await cookies()
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Called from a Server Component: cookies cannot be written.
          // proxy.ts (plan 3) takes care of refreshing the session.
        }
      },
    },
  })
}
