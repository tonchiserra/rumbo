import 'server-only'
import { cacheLife, io } from 'next/cache'

/**
 * Current time of the request. `io()` takes everything after it out of the prerender:
 * the component that uses it must be inside <Suspense>. For whatever changes with the shift.
 */
export async function serverNow(): Promise<Date> {
  await io()
  return new Date()
}

/**
 * Cached reference time (renewed every hour). For per-day calculations on static pages,
 * like "actualizado hace X días" or the range of upcoming duty shifts. Not suitable for the current shift.
 */
export async function referenceTime(): Promise<string> {
  'use cache'
  cacheLife('hours')
  return new Date().toISOString()
}
