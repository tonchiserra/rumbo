import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { aTarifa } from './mapeos'
import { tags } from './tags'
import type { TarifasLocalidad } from './tipos'

/** Destinos ordenados y todas las tarifas visibles de la localidad: las base y las de conductores visibles (RLS). */
export async function obtenerTarifas(localidadId: string): Promise<TarifasLocalidad> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.tarifas(localidadId))
  const cliente = crearClientePublico()
  const [destinos, tarifas] = await Promise.all([
    cliente.from('destinos').select('id, nombre').eq('localidad_id', localidadId).order('orden').order('nombre'),
    cliente.from('tarifas').select('destino_id, conductor_id, precio, actualizado_at').eq('localidad_id', localidadId),
  ])
  if (destinos.error) throw new Error(`No se pudieron leer los destinos: ${destinos.error.message}`)
  if (tarifas.error) throw new Error(`No se pudieron leer las tarifas: ${tarifas.error.message}`)
  return { destinos: destinos.data, tarifas: tarifas.data.map(aTarifa) }
}
