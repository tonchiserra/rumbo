import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { aTurnoPublico } from './mapeos'
import { tags } from './tags'
import type { TurnoPublico } from './tipos'

/**
 * Turnos entre dos fechas (YYYY-MM-DD, máximo 62 días) vía turnos_publicos(): incluye nombre y teléfono
 * del conductor de guardia aunque su perfil no sea visible (spec 8.5).
 */
export async function obtenerTurnos(
  localidad: { id: string; slug: string },
  desde: string,
  hasta: string,
): Promise<TurnoPublico[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.guardias(localidad.id))
  const { data, error } = await crearClientePublico().rpc('turnos_publicos', {
    p_localidad_slug: localidad.slug,
    p_desde: desde,
    p_hasta: hasta,
  })
  if (error) throw new Error(`No se pudieron leer las guardias: ${error.message}`)
  return data.map(aTurnoPublico)
}
