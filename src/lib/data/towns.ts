import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { notFound } from 'next/navigation'
import { esSlugValido } from '@/lib/dominio/slug'
import { crearClientePublico } from '@/lib/supabase/publico'
import { COLUMNAS_LOCALIDAD } from './columnas'
import { aLocalidad } from './mapeos'
import { tags } from './tags'
import type { Localidad } from './tipos'

export async function obtenerLocalidad(slug: string): Promise<Localidad | null> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.localidades())
  const { data, error } = await crearClientePublico()
    .from('localidades')
    .select(COLUMNAS_LOCALIDAD)
    .eq('slug', slug)
    .eq('activa', true)
    .maybeSingle()
  if (error) throw new Error(`No se pudo leer la localidad: ${error.message}`)
  return data ? aLocalidad(data) : null
}

export async function listarSlugsLocalidades(): Promise<string[]> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.localidades())
  const { data, error } = await crearClientePublico().from('localidades').select('slug').eq('activa', true).order('slug')
  if (error) throw new Error(`No se pudieron leer las localidades: ${error.message}`)
  return data.map((fila) => fila.slug)
}

/** Para las páginas: valida el slug de la URL antes de consultar y responde 404 si no existe. */
export async function obtenerLocalidadOFallar(slug: string): Promise<Localidad> {
  const localidad = esSlugValido(slug) ? await obtenerLocalidad(slug) : null
  if (!localidad) notFound()
  return localidad
}
