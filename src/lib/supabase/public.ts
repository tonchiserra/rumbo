import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { envPublico } from '@/lib/env'
import type { Database } from './database.types'

/**
 * Cliente SIN cookies ni sesión (rol anon, sujeto a RLS).
 * Para lecturas públicas cacheables (dentro de 'use cache'). Nunca usarlo para escribir.
 * Recordatorio: el rol anon tiene SELECT por columna en `conductores`; listar columnas, nunca `select('*')`.
 */
export function crearClientePublico() {
  const env = envPublico()
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
