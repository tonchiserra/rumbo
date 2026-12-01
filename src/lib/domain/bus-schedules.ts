import { slugify } from './slug'
import { addDays, localParts, toIsoDate } from './time-zone'

/** Day types of a bus schedule. A holiday runs the sunday schedule. */
export type ServiceDay = 'weekday' | 'saturday' | 'sunday'

export const SERVICE_DAYS: readonly ServiceDay[] = ['weekday', 'saturday', 'sunday']

export const SERVICE_DAY_LABELS: Record<ServiceDay, string> = {
  weekday: 'Hábiles',
  saturday: 'Sábados',
  sunday: 'Domingos y feriados',
}

/** A stop of a trip. `minutes` counts from the midnight of the service day (over 1440 after midnight). */
export type BusStopVisit = { name: string; locality: string; townId: string | null; minutes: number }

/** One departure of a company, with its stops in order. Dates are ISO (YYYY-MM-DD). */
export type BusTrip = {
  id: string
  company: string
  route: string | null
  notes: string | null
  serviceDays: ServiceDay[]
  validFrom: string | null
  validUntil: string | null
  stops: BusStopVisit[]
}

/** A trip seen from one place to another: where and when you get on, where and when you get off. */
export type BusConnection = Omit<BusTrip, 'stops'> & {
  from: { name: string; minutes: number }
  to: { name: string; minutes: number }
}

export type BusDestination = { locality: string; slug: string; trips: number }

/** The day type of an ISO date: holidays count as sundays. */
export function serviceDayOf(date: string, holidays: ReadonlySet<string>): ServiceDay {
  if (holidays.has(date)) return 'sunday'
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay()
  if (weekday === 0) return 'sunday'
  if (weekday === 6) return 'saturday'
  return 'weekday'
}

function inSeason(trip: Pick<BusTrip, 'validFrom' | 'validUntil'>, date: string): boolean {
  return (trip.validFrom === null || trip.validFrom <= date) && (trip.validUntil === null || date <= trip.validUntil)
}

/** Whether a trip runs on a date: its day type and its season. */
export function runsOn(trip: Pick<BusTrip, 'serviceDays' | 'validFrom' | 'validUntil'>, date: string, holidays: ReadonlySet<string>): boolean {
  return trip.serviceDays.includes(serviceDayOf(date, holidays)) && inSeason(trip, date)
}

/** The locality of the town's own stops ("Totoras"), or null if the town has no stops. */
export function townLocality(trips: readonly BusTrip[], townId: string): string | null {
  for (const trip of trips) {
    const stop = trip.stops.find((visit) => visit.townId === townId)
    if (stop) return stop.locality
  }
  return null
}

/**
 * Where you can go from the town: the localities a trip reaches after one of the town's stops. The
 * ends of the routes come first (more trips ending there, first: Rosario before the towns on the
 * way, which get the same buses), then the most served, then by name. The town's own locality is
 * not a destination.
 */
export function destinationsFrom(trips: readonly BusTrip[], townId: string): BusDestination[] {
  const home = townLocality(trips, townId)
  const counts = new Map<string, number>()
  const ends = new Map<string, number>()
  for (const trip of trips) {
    const start = trip.stops.findIndex((visit) => visit.townId === townId)
    if (start === -1) continue
    const after = trip.stops.slice(start + 1)
    const reached = new Set(after.map((visit) => visit.locality))
    reached.delete(home ?? '')
    for (const locality of reached) counts.set(locality, (counts.get(locality) ?? 0) + 1)
    const last = after.at(-1)?.locality
    if (last && reached.has(last)) ends.set(last, (ends.get(last) ?? 0) + 1)
  }
  return [...counts]
    .map(([locality, count]) => ({ locality, slug: slugify(locality), trips: count }))
    .sort(
      (a, b) =>
        (ends.get(b.locality) ?? 0) - (ends.get(a.locality) ?? 0) ||
        b.trips - a.trips ||
        a.locality.localeCompare(b.locality, 'es'),
    )
}

/**
 * The trips that go from a place to a locality, as connections sorted by departure. You get on at
 * the first stop that matches `isOrigin` and off at the last stop of the destination locality after it.
 */
export function connections(
  trips: readonly BusTrip[],
  isOrigin: (visit: BusStopVisit) => boolean,
  destination: string,
): BusConnection[] {
  const result: BusConnection[] = []
  for (const { stops, ...trip } of trips) {
    const start = stops.findIndex(isOrigin)
    if (start === -1) continue
    const from = stops[start]
    const to = stops.slice(start + 1).findLast((visit) => visit.locality === destination)
    if (!from || !to || to.locality === from.locality) continue
    result.push({ ...trip, from: { name: from.name, minutes: from.minutes }, to: { name: to.name, minutes: to.minutes } })
  }
  return result.sort((a, b) => a.from.minutes - b.from.minutes || a.company.localeCompare(b.company, 'es'))
}

/** The connections that run on a date, by departure. */
export function departuresOn(list: readonly BusConnection[], date: string, holidays: ReadonlySet<string>): BusConnection[] {
  return list.filter((connection) => runsOn(connection, date, holidays))
}

/** The timetable of a day type in the season of `date`, by departure. */
export function timetable(list: readonly BusConnection[], day: ServiceDay, date: string): BusConnection[] {
  return list.filter((connection) => connection.serviceDays.includes(day) && inSeason(connection, date))
}

export type NextDepartures = { day: 'today' | 'tomorrow'; date: string; departures: BusConnection[] }

/**
 * The next departures from now (town time). Today's, including yesterday's trips that leave after
 * midnight; if none is left, tomorrow's first ones. `minutes` stay relative to the returned date.
 */
export function nextDepartures(
  list: readonly BusConnection[],
  now: Date,
  timeZone: string,
  holidays: ReadonlySet<string>,
  limit: number,
): NextDepartures {
  const local = localParts(now, timeZone)
  const today = toIsoDate(local)
  const minutes = local.hour * 60 + local.minute
  const fromYesterday = departuresOn(list, addDays(today, -1), holidays)
    .filter((connection) => connection.from.minutes >= 1440)
    .map((connection) => shiftDay(connection, -1440))
  const left = [...fromYesterday, ...departuresOn(list, today, holidays)]
    // Within the next 24 hours: today's after-midnight trips leave tomorrow, past this window.
    .filter((connection) => connection.from.minutes >= minutes && connection.from.minutes < minutes + 1440)
    .sort((a, b) => a.from.minutes - b.from.minutes)
  if (left.length > 0) return { day: 'today', date: today, departures: left.slice(0, limit) }
  const tomorrow = addDays(today, 1)
  return { day: 'tomorrow', date: tomorrow, departures: departuresOn(list, tomorrow, holidays).slice(0, limit) }
}

function shiftDay(connection: BusConnection, delta: number): BusConnection {
  return {
    ...connection,
    from: { ...connection.from, minutes: connection.from.minutes + delta },
    to: { ...connection.to, minutes: connection.to.minutes + delta },
  }
}

/** "06:05" from minutes after midnight (wraps past 24 h). */
export function clockText(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`
}

/** "35 min", "2 h", "1 h 35 min". */
export function durationText(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

/** The next bus to the town's most served destination, and how long until it leaves. */
export type NextBus = {
  destination: BusDestination
  day: NextDepartures['day']
  departure: BusConnection
  /** From now (town time) until it leaves; tomorrow's first bus counts the night in between. */
  minutesUntil: number
}

/**
 * For the home page: the next departure from the town to its most served destination (today's or,
 * when none is left, tomorrow's first). null when the town has no bus stops or nothing runs.
 */
export function nextBusFromTown(
  trips: readonly BusTrip[],
  townId: string,
  now: Date,
  timeZone: string,
  holidays: ReadonlySet<string>,
): NextBus | null {
  const destination = destinationsFrom(trips, townId)[0]
  if (!destination) return null
  const list = connections(trips, (visit) => visit.townId === townId, destination.locality)
  const next = nextDepartures(list, now, timeZone, holidays, 1)
  const departure = next.departures[0]
  if (!departure) return null
  const local = localParts(now, timeZone)
  const minutesUntil = departure.from.minutes + (next.day === 'tomorrow' ? 1440 : 0) - (local.hour * 60 + local.minute)
  return { destination, day: next.day, departure, minutesUntil }
}

/** "Sale ahora", "En 25 min", "En 1 h 10 min". */
export function waitText(minutes: number): string {
  return minutes <= 0 ? 'Sale ahora' : `En ${durationText(minutes)}`
}

/**
 * A ticket price from the town to a locality, as the company publishes it ("Boletos solo en
 * efectivo" is `cashOnly`). `updatedOn` is the ISO date of the price list.
 */
export type BusFare = { company: string; destination: string; price: number; updatedOn: string; cashOnly: boolean }

/** The prices to one destination (matched by its slug, like the destination chips), cheapest first. */
export function faresTo(fares: readonly BusFare[], destinationSlug: string): BusFare[] {
  return fares.filter((fare) => slugify(fare.destination) === destinationSlug).sort((a, b) => a.price - b.price)
}

export type CompanyFares = { company: string; cashOnly: boolean; updatedOn: string; fares: BusFare[] }

/**
 * Every price of the town, per company (by name), each list from the cheapest; `updatedOn` is the
 * company's newest price list.
 */
export function faresByCompany(fares: readonly BusFare[]): CompanyFares[] {
  const byCompany = new Map<string, BusFare[]>()
  for (const fare of fares) byCompany.set(fare.company, [...(byCompany.get(fare.company) ?? []), fare])
  return [...byCompany]
    .map(([company, list]) => ({
      company,
      cashOnly: list.every((fare) => fare.cashOnly),
      updatedOn: list.reduce((newest, fare) => (fare.updatedOn > newest ? fare.updatedOn : newest), list[0]!.updatedOn),
      fares: [...list].sort((a, b) => a.price - b.price || a.destination.localeCompare(b.destination, 'es')),
    }))
    .sort((a, b) => a.company.localeCompare(b.company, 'es'))
}
