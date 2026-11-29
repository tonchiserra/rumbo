import type { PostgrestError } from '@supabase/supabase-js'
import type { ServerSupabaseClient } from '@/lib/supabase/server'

/** The session client: the admin reads and writes as themselves, under RLS. */
export type AdminSupabase = ServerSupabaseClient

/** Result of an admin read. Server Actions check `error`; pages use `unwrap`. */
export type Read<T> = { data: T; error: null } | { data: null; error: PostgrestError }

/** For pages: a failed read goes to admin/error.tsx, which never shows the raw error (spec 11). */
export function unwrap<T>(read: Read<T>, what: string): T {
  if (read.error !== null) throw new Error(`Could not read ${what}: ${read.error.message}`)
  return read.data
}
