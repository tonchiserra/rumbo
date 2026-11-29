import { z } from 'zod'

/** Same limit as the database CHECK on fares.price and shared_rides.price_per_person. */
export const MAX_PRICE = 100_000_000

/** "$ 45.000", "45.000" or "45000" → 45000. null if it is not a whole number of pesos. */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/\$/g, '').replace(/\s/g, '')
  if (!/^(\d{1,3}(\.\d{3})+|\d+)$/.test(clean)) return null
  const value = Number(clean.replace(/\./g, ''))
  return Number.isSafeInteger(value) ? value : null
}

const PRICE_MESSAGE = 'Escribí el precio en pesos, sin centavos (por ejemplo 45.000).'

/** Required price field (text in the form, integer after parsing). */
export const priceField = z
  .string()
  .trim()
  .transform((text, ctx) => {
    const value = parsePrice(text)
    if (value === null || value < 1 || value > MAX_PRICE) {
      ctx.addIssue({ code: 'custom', message: PRICE_MESSAGE })
      return z.NEVER
    }
    return value
  })

/** Optional price field: '' is "no price". */
export const optionalPriceField = z
  .string()
  .trim()
  .transform((text, ctx) => {
    if (text === '') return null
    const value = parsePrice(text)
    if (value === null || value < 1 || value > MAX_PRICE) {
      ctx.addIssue({ code: 'custom', message: PRICE_MESSAGE })
      return z.NEVER
    }
    return value
  })

/** Optional text: trimmed, '' becomes null. */
export function optionalText(max: number, message: string) {
  return z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => (value.length > 0 ? value : null))
}
