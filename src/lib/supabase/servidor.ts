import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { envPublico } from '@/lib/env'
import type { Database } from './database.types'

/**
 * Cliente con la sesión del usuario (cookies). Para /panel, /admin y Server Actions.
 * No usar dentro de 'use cache': cookies() está prohibido ahí.
 * Para verificar al usuario en el servidor usar `auth.getClaims()`, nunca `getSession()`.
 */
export async function crearClienteServidor() {
  const env = envPublico()
  const almacenCookies = await cookies()
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return almacenCookies.getAll()
      },
      setAll(cookiesParaGuardar) {
        try {
          for (const { name, value, options } of cookiesParaGuardar) {
            almacenCookies.set(name, value, options)
          }
        } catch {
          // Llamado desde un Server Component: no se pueden escribir cookies.
          // proxy.ts (plan 3) se encarga de refrescar la sesión.
        }
      },
    },
  })
}
