import { capitalize, longDate } from './format'
import { addDays, instantFromLocal, localParts, toIsoDate } from './time-zone'

/** Rides that have not departed yet, from the nearest to the furthest (spec 8.4). */
export function upcomingRides<T extends { departsAt: string }>(rides: readonly T[], now: Date): T[] {
  return rides
    .filter((ride) => Date.parse(ride.departsAt) > now.getTime())
    .sort((a, b) => Date.parse(a.departsAt) - Date.parse(b.departsAt))
}

/** Groups ALREADY SORTED rides by their local departure date. */
export function groupByDay<T extends { departsAt: string }>(
  rides: readonly T[],
  timeZone: string,
): { date: string; rides: T[] }[] {
  const groups: { date: string; rides: T[] }[] = []
  for (const ride of rides) {
    const date = toIsoDate(localParts(new Date(ride.departsAt), timeZone))
    const last = groups.at(-1)
    if (last?.date === date) last.rides.push(ride)
    else groups.push({ date, rides: [ride] })
  }
  return groups
}

export function seatsText(available: number): string {
  if (available <= 0) return 'Completo'
  return available === 1 ? '1 lugar libre' : `${available} lugares libres`
}

export const MAX_SEATS_PER_BOOKING = 4

export function seatOptions(available: number, max: number = MAX_SEATS_PER_BOOKING): number[] {
  return Array.from({ length: Math.max(0, Math.min(available, max)) }, (_, index) => index + 1)
}

/** Same maximum as the shared_rides_total_seats_range CHECK (available seats go from 0 to the total). */
export const MAX_RIDE_SEATS = 20

/** How far ahead a ride can be published (spec 8.4: one row per chosen date). */
export const PUBLISH_WINDOW_DAYS = 14

/** Dates (YYYY-MM-DD) offered in the publish form: from today, in the town's time zone. */
export function publishDates(today: string, days: number = PUBLISH_WINDOW_DAYS): string[] {
  return Array.from({ length: days }, (_, index) => addDays(today, index))
}

/** "Hoy, domingo 29 de noviembre", "Mañana, lunes 30 de noviembre", "Martes 1 de diciembre". */
export function publishDateLabel(date: string, today: string, timeZone: string): string {
  const text = longDate(instantFromLocal(date, 12 * 60, timeZone), timeZone)
  if (date === today) return `Hoy, ${text}`
  if (date === addDays(today, 1)) return `Mañana, ${text}`
  return capitalize(text)
}
