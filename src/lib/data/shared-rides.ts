import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { SELECCION_VIAJE } from './columnas'
import { aViajePublico } from './mapeos'
import { tags } from './tags'
import type { ViajePublico } from './tipos'

/**
 * Viajes publicados y futuros de conductores visibles (lo filtra RLS al llenar el caché).
 * Como el caché puede tener viajes que ya salieron, la pantalla vuelve a filtrar con la hora actual.
 */
export async function listarViajes(localidadId: string): Promise<ViajePublico[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.viajes(localidadId))
  const { data, error } = await crearClientePublico()
    .from('viajes_compartidos')
    .select(SELECCION_VIAJE)
    .eq('localidad_id', localidadId)
    .order('sale_at')
    .limit(100)
  if (error) throw new Error(`No se pudieron leer los viajes: ${error.message}`)
  return data.map(aViajePublico)
}
