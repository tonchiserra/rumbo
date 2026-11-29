import { createBrowserClient } from '@supabase/ssr'
import { envPublico } from '@/lib/env'
import type { Database } from './database.types'

/** Cliente del navegador: Realtime (disponibles ahora) y login con Google. */
export function crearClienteNavegador() {
  const env = envPublico()
  return createBrowserClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
}
