import type { Shift } from './shifts'
import { addDays, toIsoDate } from './time-zone'

const MONTH_FORMAT = /^(\d{4})-(0[1-9]|1[0-2])$/

/** Month in YYYY-MM format (the `?mes=` URL param). */
export function isValidMonth(value: unknown): value is string {
  return typeof value === 'string' && MONTH_FORMAT.test(value)
}

function monthParts(month: string): { year: number; month: number } {
  const match = MONTH_FORMAT.exec(month)
  if (!match) throw new Error(`Invalid month: ${month}`)
  return { year: Number(match[1]), month: Number(match[2]) }
}

export function monthOfDate(isoDate: string): string {
  return isoDate.slice(0, 7)
}

export function addMonths(month: string, delta: number): string {
  const parts = monthParts(month)
  const date = new Date(Date.UTC(parts.year, parts.month - 1 + delta, 1))
  return toIsoDate({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: 1 }).slice(0, 7)
}

export function monthRange(month: string): { from: string; to: string } {
  const from = `${month}-01`
  return { from, to: addDays(`${addMonths(month, 1)}-01`, -1) }
}

/** "diciembre de 2026" */
export function monthName(month: string): string {
  const parts = monthParts(month)
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(parts.year, parts.month - 1, 1)),
  )
}

export type CalendarDay<T> = { date: string; dayOfMonth: number; shifts: { day: T | null; night: T | null } }

/** One item per day of the month, with the shift of each period (or null if it was not loaded). */
export function daysOfMonth<T extends Shift>(month: string, shifts: readonly T[]): CalendarDay<T>[] {
  const { from, to } = monthRange(month)
  const byKey = new Map(shifts.map((shift) => [`${shift.date}|${shift.period}`, shift]))
  const days: CalendarDay<T>[] = []
  for (let date = from, dayOfMonth = 1; date <= to; date = addDays(date, 1), dayOfMonth++) {
    days.push({
      date,
      dayOfMonth,
      shifts: { day: byKey.get(`${date}|day`) ?? null, night: byKey.get(`${date}|night`) ?? null },
    })
  }
  return days
}
