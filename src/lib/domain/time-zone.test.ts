import { describe, expect, it } from 'vitest'
import { addDays, fromIsoDate, instantFromLocal, localParts, offsetMinutes, toIsoDate } from './time-zone'

const AR = 'America/Argentina/Buenos_Aires'

describe('localParts', () => {
  it('converts a UTC instant to Argentina time', () => {
    expect(localParts(new Date('2026-11-29T02:30:00Z'), AR)).toEqual({
      year: 2026,
      month: 11,
      day: 28,
      hour: 23,
      minute: 30,
    })
  })

  it('uses 0, not 24, for midnight', () => {
    expect(localParts(new Date('2026-11-30T03:00:00Z'), AR)).toEqual({
      year: 2026,
      month: 11,
      day: 30,
      hour: 0,
      minute: 0,
    })
  })
})

describe('offsetMinutes', () => {
  it('Argentina is UTC-3', () => {
    expect(offsetMinutes(new Date('2026-11-29T12:00:00Z'), AR)).toBe(-180)
  })

  it('UTC returns 0', () => {
    expect(offsetMinutes(new Date('2026-11-29T12:00:00Z'), 'UTC')).toBe(0)
  })
})

describe('ISO dates', () => {
  it('pads with leading zeros', () => {
    expect(toIsoDate({ year: 2026, month: 3, day: 5 })).toBe('2026-03-05')
  })

  it('parses an ISO date', () => {
    expect(fromIsoDate('2026-03-05')).toEqual({ year: 2026, month: 3, day: 5 })
  })

  it('rejects invalid formats', () => {
    expect(() => fromIsoDate('29/11/2026')).toThrow('Invalid date')
  })

  it.each([
    ['2026-11-30', 1, '2026-12-01'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-03-01', -1, '2026-02-28'],
  ] as const)('addDays(%s, %i) = %s', (date, days, expected) => {
    expect(addDays(date, days)).toBe(expected)
  })
})

describe('instantFromLocal', () => {
  it('22:00 in Argentina is 01:00 UTC the next day', () => {
    expect(instantFromLocal('2026-11-29', 22 * 60, AR).toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('06:00 in Argentina is 09:00 UTC', () => {
    expect(instantFromLocal('2026-11-29', 6 * 60, AR).toISOString()).toBe('2026-11-29T09:00:00.000Z')
  })

  it('works in time zones with daylight saving time', () => {
    // Madrid is UTC+2 in July.
    expect(instantFromLocal('2026-07-01', 12 * 60, 'Europe/Madrid').toISOString()).toBe('2026-07-01T10:00:00.000Z')
  })
})
