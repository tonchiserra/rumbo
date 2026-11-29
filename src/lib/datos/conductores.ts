import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { SELECCION_CONDUCTOR } from './columnas'
import { aConductorPublico } from './mapeos'
import { tags } from './tags'
import type { ConductorPublico } from './tipos'

/** Conductores activos y visibles de la localidad (lo filtra RLS), ordenados por nombre. */
export async function listarConductores(localidadId: string): Promise<ConductorPublico[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.conductores(localidadId))
  const { data, error } = await crearClientePublico()
    .from('conductores')
    .select(SELECCION_CONDUCTOR)
    .eq('localidad_id', localidadId)
    .order('nombre')
  if (error) throw new Error(`No se pudieron leer los conductores: ${error.message}`)
  return data.map(aConductorPublico)
}

export async function obtenerConductor(localidadId: string, slug: string): Promise<ConductorPublico | null> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.conductores(localidadId))
  const { data, error } = await crearClientePublico()
    .from('conductores')
    .select(SELECCION_CONDUCTOR)
    .eq('localidad_id', localidadId)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw new Error(`No se pudo leer el conductor: ${error.message}`)
  if (!data) return null
  cacheTag(tags.conductor(data.id))
  return aConductorPublico(data)
}
