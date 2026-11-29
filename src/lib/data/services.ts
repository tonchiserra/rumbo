import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { crearClientePublico } from '@/lib/supabase/publico'
import { tags } from './tags'
import type { Servicio } from './tipos'

export async function listarServicios(): Promise<Servicio[]> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.servicios())
  const { data, error } = await crearClientePublico().from('servicios').select('slug, nombre').order('nombre')
  if (error) throw new Error(`No se pudieron leer los servicios: ${error.message}`)
  return data
}
