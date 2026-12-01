import { describe, expect, it } from 'vitest'
import {
  type BusTrip,
  clockText,
  connections,
  destinationsFrom,
  durationText,
  faresByCompany,
  faresTo,
  nextBusFromTown,
  nextDepartures,
  runsOn,
  serviceDayOf,
  timetable,
  townLocality,
  waitText,
} from './bus-schedules'

const TOWN = 'town-totoras'
const TZ = 'America/Argentina/Buenos_Aires'
const NO_HOLIDAYS = new Set<string>()

const totoras = (minutes: number) => ({ name: 'Terminal de Totoras', locality: 'Totoras', townId: TOWN, minutes })
const canada = (minutes: number) => ({ name: 'Terminal de Cañada de Gómez', locality: 'Cañada de Gómez', townId: null, minutes })
const rosario = (minutes: number, name = 'Terminal de Rosario') => ({ name, locality: 'Rosario', townId: null, minutes })

function trip(id: string, stops: BusTrip['stops'], overrides: Partial<BusTrip> = {}): BusTrip {
  return { id, company: 'Expreso Pampa', route: null, notes: null, serviceDays: ['weekday'], validFrom: null, validUntil: null, stops, ...overrides }
}

// 05:30 → 06:05 → 07:20, and a late one at 23:30 that reaches Rosario after midnight.
const TRIPS: BusTrip[] = [
  trip('a', [totoras(330), canada(365), rosario(440)]),
  trip('b', [totoras(1410), canada(1445), rosario(1520)]),
  trip('c', [rosario(420), canada(495), totoras(530)]),
  trip('d', [totoras(600), rosario(700)], { company: 'Transportes del Sur', serviceDays: ['saturday', 'sunday'] }),
]

describe('serviceDayOf', () => {
  it('maps weekdays, saturdays and sundays', () => {
    expect(serviceDayOf('2026-11-30', NO_HOLIDAYS)).toBe('weekday') // Monday
    expect(serviceDayOf('2026-12-05', NO_HOLIDAYS)).toBe('saturday')
    expect(serviceDayOf('2026-12-06', NO_HOLIDAYS)).toBe('sunday')
  })

  it('runs the sunday schedule on holidays', () => {
    expect(serviceDayOf('2026-12-08', new Set(['2026-12-08']))).toBe('sunday')
  })
})

describe('runsOn', () => {
  it('respects the season', () => {
    const seasonal = { serviceDays: ['weekday' as const], validFrom: '2026-12-01', validUntil: '2027-02-28' }
    expect(runsOn(seasonal, '2026-11-30', NO_HOLIDAYS)).toBe(false)
    expect(runsOn(seasonal, '2026-12-01', NO_HOLIDAYS)).toBe(true)
    expect(runsOn(seasonal, '2027-03-01', NO_HOLIDAYS)).toBe(false)
  })
})

describe('destinationsFrom', () => {
  it('lists the localities reached after the town, most served first, without the town itself', () => {
    expect(destinationsFrom(TRIPS, TOWN)).toEqual([
      { locality: 'Rosario', slug: 'rosario', trips: 3 },
      { locality: 'Cañada de Gómez', slug: 'canada-de-gomez', trips: 2 },
    ])
  })

  it('puts the end of the route before the towns on the way, even with the same buses', () => {
    const clason = (minutes: number) => ({ name: 'Clason', locality: 'Clason', townId: null, minutes })
    const viaClason = [
      trip('a', [totoras(360), clason(380), rosario(450)]),
      trip('b', [totoras(600), clason(620), rosario(690)]),
    ]
    expect(destinationsFrom(viaClason, TOWN).map((destination) => destination.locality)).toEqual(['Rosario', 'Clason'])
  })

  it('finds the town locality for the way back', () => {
    expect(townLocality(TRIPS, TOWN)).toBe('Totoras')
    expect(townLocality(TRIPS, 'other')).toBeNull()
  })
})

describe('connections', () => {
  it('gets on at the town and off at the last stop of the destination', () => {
    const list = connections(
      [trip('x', [totoras(330), rosario(430, 'Circunvalación'), rosario(440)])],
      (visit) => visit.townId === TOWN,
      'Rosario',
    )
    expect(list.map((connection) => [connection.from.name, connection.to.name, connection.to.minutes])).toEqual([
      ['Terminal de Totoras', 'Terminal de Rosario', 440],
    ])
  })

  it('covers the way back and skips trips in the other direction', () => {
    const back = connections(TRIPS, (visit) => visit.locality === 'Rosario', 'Totoras')
    expect(back.map((connection) => connection.id)).toEqual(['c'])
  })

  it('sorts by departure', () => {
    const there = connections(TRIPS, (visit) => visit.townId === TOWN, 'Rosario')
    expect(there.map((connection) => connection.id)).toEqual(['a', 'd', 'b'])
  })
})

describe('nextDepartures', () => {
  const there = connections(TRIPS, (visit) => visit.townId === TOWN, 'Rosario')

  it("returns today's departures left", () => {
    // Monday 2026-11-30, 05:00 in Argentina (08:00 UTC)
    const next = nextDepartures(there, new Date('2026-11-30T08:00:00Z'), TZ, NO_HOLIDAYS, 5)
    expect(next.day).toBe('today')
    expect(next.departures.map((connection) => connection.id)).toEqual(['a', 'b'])
  })

  it("moves to tomorrow's first ones when none is left", () => {
    // Friday 2026-12-04 23:45: tomorrow is a saturday
    const next = nextDepartures(there, new Date('2026-12-05T02:45:00Z'), TZ, NO_HOLIDAYS, 5)
    expect(next).toMatchObject({ day: 'tomorrow', date: '2026-12-05' })
    expect(next.departures.map((connection) => connection.id)).toEqual(['d'])
  })

  it("includes yesterday's trips that leave after midnight", () => {
    const late = connections([trip('n', [totoras(1450), rosario(1530)])], (visit) => visit.townId === TOWN, 'Rosario')
    // Tuesday 2026-12-01 00:05: the Monday trip leaves at 00:10
    const next = nextDepartures(late, new Date('2026-12-01T03:05:00Z'), TZ, NO_HOLIDAYS, 5)
    expect(next.day).toBe('today')
    expect(next.departures.map((connection) => clockText(connection.from.minutes))).toEqual(['00:10'])
  })
})

describe('timetable', () => {
  it('lists a day type within the season of the date', () => {
    const there = connections(TRIPS, (visit) => visit.townId === TOWN, 'Rosario')
    expect(timetable(there, 'saturday', '2026-11-30').map((connection) => connection.id)).toEqual(['d'])
    expect(timetable(there, 'weekday', '2026-11-30').map((connection) => connection.id)).toEqual(['a', 'b'])
  })
})

describe('text helpers', () => {
  it('writes clock times, wrapping past midnight', () => {
    expect(clockText(365)).toBe('06:05')
    expect(clockText(1520)).toBe('01:20')
  })

  it('writes durations', () => {
    expect(durationText(35)).toBe('35 min')
    expect(durationText(120)).toBe('2 h')
    expect(durationText(95)).toBe('1 h 35 min')
  })
})

describe('nextBusFromTown', () => {
  it('picks the most served destination and counts the minutes until the next departure', () => {
    // Monday 2026-11-30, 05:00: trip "a" leaves at 05:30
    const next = nextBusFromTown(TRIPS, TOWN, new Date('2026-11-30T08:00:00Z'), TZ, NO_HOLIDAYS)
    expect(next).toMatchObject({ destination: { locality: 'Rosario' }, day: 'today', departure: { id: 'a' }, minutesUntil: 30 })
  })

  it("counts the night in between for tomorrow's first bus", () => {
    // Friday 2026-12-04 23:45: the saturday trip "d" leaves at 10:00
    const next = nextBusFromTown(TRIPS, TOWN, new Date('2026-12-05T02:45:00Z'), TZ, NO_HOLIDAYS)
    expect(next).toMatchObject({ day: 'tomorrow', departure: { id: 'd' }, minutesUntil: 15 + 600 })
  })

  it('is null for a town without stops', () => {
    expect(nextBusFromTown(TRIPS, 'other', new Date('2026-11-30T08:00:00Z'), TZ, NO_HOLIDAYS)).toBeNull()
  })

  it('says how long until it leaves', () => {
    expect(waitText(0)).toBe('Sale ahora')
    expect(waitText(25)).toBe('En 25 min')
    expect(waitText(70)).toBe('En 1 h 10 min')
  })
})

describe('bus fares', () => {
  const guemes = (destination: string, price: number, updatedOn = '2026-11-05') => ({
    company: 'Empresa General Güemes',
    destination,
    price,
    updatedOn,
    cashOnly: true,
  })
  const fares = [
    guemes('Rosario', 13800),
    guemes('Larguía', 3000),
    guemes('Echeverría', 9400, '2026-11-20'),
    { company: 'Tata Rápido', destination: 'Rosario', price: 12500, updatedOn: '2026-10-01', cashOnly: false },
  ]

  it('finds the prices to a destination by its slug, cheapest first', () => {
    expect(faresTo(fares, 'rosario').map((fare) => [fare.company, fare.price])).toEqual([
      ['Tata Rápido', 12500],
      ['Empresa General Güemes', 13800],
    ])
    expect(faresTo(fares, 'echeverria')).toHaveLength(1)
    expect(faresTo(fares, 'rafaela')).toEqual([])
  })

  it('groups the prices per company, with its newest list date and payment', () => {
    const groups = faresByCompany(fares)
    expect(groups.map((group) => group.company)).toEqual(['Empresa General Güemes', 'Tata Rápido'])
    expect(groups[0]).toMatchObject({ cashOnly: true, updatedOn: '2026-11-20' })
    expect(groups[0]!.fares.map((fare) => fare.destination)).toEqual(['Larguía', 'Echeverría', 'Rosario'])
    expect(groups[1]).toMatchObject({ cashOnly: false, updatedOn: '2026-10-01' })
  })
})
