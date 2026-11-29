import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { aDisponibilidad } from './mapeos'
import { tags } from './tags'
import type { Disponibilidad } from './tipos'

/**
 * Estado inicial de "Disponibles ahora". El componente de cliente lo corrige con Realtime y
 * vuelve a consultar al conectarse, así que unos minutos de caché no se notan.
 */
export async function listarDisponibilidades(localidadId: string): Promise<Disponibilidad[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag(tags.disponibilidades(localidadId))
  const { data, error } = await crearClientePublico()
    .from('disponibilidades')
    .select('conductor_id, hasta')
    .eq('localidad_id', localidadId)
    .gt('hasta', new Date().toISOString())
  if (error) throw new Error(`No se pudieron leer las disponibilidades: ${error.message}`)
  return data.map(aDisponibilidad)
}
