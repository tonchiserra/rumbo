import { describe, expect, it } from 'vitest'
import {
  groupByDay,
  PUBLISH_WINDOW_DAYS,
  publishDateLabel,
  publishDates,
  seatOptions,
  seatsText,
  upcomingRides,
} from './shared-rides'

const AR = 'America/Argentina/Buenos_Aires'

describe('upcomingRides', () => {
  it('drops the ones that already left and sorts by departure', () => {
    const rides = [
      { id: 'late', departsAt: '2026-12-01T20:00:00Z' },
      { id: 'past', departsAt: '2026-12-01T10:00:00Z' },
      { id: 'early', departsAt: '2026-12-01T13:00:00Z' },
    ]
    expect(upcomingRides(rides, new Date('2026-12-01T12:00:00Z')).map((r) => r.id)).toEqual(['early', 'late'])
  })
})

describe('groupByDay', () => {
  it('groups by the local departure date', () => {
    const rides = [
      { id: 'a', departsAt: '2026-12-01T12:00:00Z' }, // 09:00 on 12/1 in Argentina
      { id: 'b', departsAt: '2026-12-02T01:00:00Z' }, // 22:00 on 12/1 in Argentina
      { id: 'c', departsAt: '2026-12-02T10:00:00Z' }, // 07:00 on 12/2
    ]
    expect(groupByDay(rides, AR).map((g) => [g.date, g.rides.map((r) => r.id)])).toEqual([
      ['2026-12-01', ['a', 'b']],
      ['2026-12-02', ['c']],
    ])
  })
})

describe('seatsText', () => {
  it.each([
    [0, 'Completo'],
    [1, '1 lugar libre'],
    [3, '3 lugares libres'],
  ])('%i → %s', (available, expected) => {
    expect(seatsText(available)).toBe(expected)
  })
})

describe('seatOptions', () => {
  it('offers from 1 up to the available seats, with a maximum of 4', () => {
    expect(seatOptions(0)).toEqual([])
    expect(seatOptions(2)).toEqual([1, 2])
    expect(seatOptions(6)).toEqual([1, 2, 3, 4])
  })
})

describe('publishDates', () => {
  it('offers two weeks from today, crossing months', () => {
    const dates = publishDates('2026-11-29')
    expect(dates).toHaveLength(PUBLISH_WINDOW_DAYS)
    expect(dates.slice(0, 3)).toEqual(['2026-11-29', '2026-11-30', '2026-12-01'])
    expect(dates.at(-1)).toBe('2026-12-12')
  })
})

describe('publishDateLabel', () => {
  it('names today and tomorrow, and capitalizes the rest', () => {
    expect(publishDateLabel('2026-11-29', '2026-11-29', AR)).toBe('Hoy, domingo 29 de noviembre')
    expect(publishDateLabel('2026-11-30', '2026-11-29', AR)).toBe('Mañana, lunes 30 de noviembre')
    expect(publishDateLabel('2026-12-01', '2026-11-29', AR)).toBe('Martes 1 de diciembre')
  })
})
