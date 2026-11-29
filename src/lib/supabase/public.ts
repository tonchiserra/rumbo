import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { publicEnv } from '@/lib/env'
import type { Database } from './database.types'

/**
 * Client WITHOUT cookies or session (anon role, subject to RLS).
 * For cacheable public reads (inside 'use cache'). Never use it to write.
 * Reminder: the anon role has column-level SELECT on `drivers`; list columns, never `select('*')`.
 */
export function createPublicSupabaseClient() {
  const env = publicEnv()
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
