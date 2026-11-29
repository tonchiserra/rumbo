import 'server-only'
import { cacheLife, io } from 'next/cache'

/**
 * Hora actual del request. `io()` saca del prerender todo lo que viene después:
 * el componente que la usa tiene que estar dentro de <Suspense>. Para lo que cambia con el turno.
 */
export async function ahoraEnServidor(): Promise<Date> {
  await io()
  return new Date()
}

/**
 * Hora de referencia cacheada (se renueva cada hora). Para cálculos por día en páginas estáticas,
 * como "actualizado hace X días" o el rango de las próximas guardias. No sirve para el turno actual.
 */
export async function horaDeReferencia(): Promise<string> {
  'use cache'
  cacheLife('hours')
  return new Date().toISOString()
}
