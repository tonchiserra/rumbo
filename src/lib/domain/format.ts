import { addDays } from './time-zone'

const priceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatPrice(pesos: number): string {
  return priceFormatter.format(pesos)
}

const plainNumberFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

/** Value for a price input: "48.000", without the currency sign (parsePrice reads it back). */
export function priceInputText(pesos: number): string {
  return plainNumberFormatter.format(pesos)
}

/** "jueves 12 de noviembre" */
export function longDate(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('es-AR', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).formatToParts(instant)
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? ''
  return `${value('weekday')} ${value('day')} de ${value('month')}`
}

/** "07:00" */
export function shortTime(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant)
}

/** "Actualizado hoy", "Actualizado ayer", "Actualizado hace 12 días" (spec 8.3). */
export function ageText(days: number): string {
  if (days <= 0) return 'Actualizado hoy'
  if (days === 1) return 'Actualizado ayer'
  return `Actualizado hace ${days} días`
}

/** "Toyota Etios · Gris · 4 lugares". null if there is no vehicle data at all. */
export function vehicleText({
  make,
  model,
  color,
  seats,
}: {
  make: string | null
  model: string | null
  color: string | null
  seats: number | null
}): string | null {
  const parts = [
    [make, model].filter((part): part is string => Boolean(part)).join(' '),
    color ?? '',
    seats ? (seats === 1 ? '1 lugar' : `${seats} lugares`) : '',
  ].filter((part) => part.length > 0)
  return parts.length > 0 ? parts.join(' · ') : null
}

/** First letter of the first and the last name: "Ana María Pérez" → "AP". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => word.length > 0)
  const first = words[0]?.charAt(0) ?? ''
  const last = words.length > 1 ? (words.at(-1)?.charAt(0) ?? '') : ''
  return `${first}${last}`.toLocaleUpperCase('es-AR')
}

export function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('es-AR') + text.slice(1)
}

/** "Hoy" or "Mañana" when an ISO date (YYYY-MM-DD) is today or tomorrow in the town; otherwise null. */
export function relativeDayLabel(date: string, today: string): 'Hoy' | 'Mañana' | null {
  if (date === today) return 'Hoy'
  if (date === addDays(today, 1)) return 'Mañana'
  return null
}
