import { describe, expect, it } from 'vitest'
import { computeAvailableUntil, isAvailabilityOption, isAvailable } from './availability'
import type { ShiftConfig } from './shifts'

const TOTORAS: ShiftConfig = {
  timeZone: 'America/Argentina/Buenos_Aires',
  dayShiftStart: '06:00',
  nightShiftStart: '22:00',
}

describe('computeAvailableUntil', () => {
  const noon = new Date('2026-11-29T15:00:00Z') // 12:00 in Argentina

  it.each([
    ['1h', '2026-11-29T16:00:00.000Z'],
    ['2h', '2026-11-29T17:00:00.000Z'],
    ['4h', '2026-11-29T19:00:00.000Z'],
    ['until-shift-change', '2026-11-30T01:00:00.000Z'],
  ] as const)('%s from noon', (option, expected) => {
    expect(computeAvailableUntil(option, noon, TOTORAS).toISOString()).toBe(expected)
  })

  it('at night, "until the shift change" ends at 06:00', () => {
    const elevenPm = new Date('2026-11-30T02:00:00Z') // 23:00 in Argentina
    expect(computeAvailableUntil('until-shift-change', elevenPm, TOTORAS).toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })

  it('never exceeds 12 hours', () => {
    const longDay = { ...TOTORAS, nightShiftStart: '23:30' }
    const sixAm = new Date('2026-11-29T09:00:00Z') // 06:00; the change would be in 17.5 h
    expect(computeAvailableUntil('until-shift-change', sixAm, longDay).toISOString()).toBe('2026-11-29T21:00:00.000Z')
  })
})

describe('isAvailable', () => {
  const now = new Date('2026-11-29T15:00:00Z')

  it('without a date is not available', () => {
    expect(isAvailable(null, now)).toBe(false)
  })

  it('with a future date is available', () => {
    expect(isAvailable(new Date('2026-11-29T15:00:01Z'), now)).toBe(true)
  })

  it('if it expires right now it is no longer available', () => {
    expect(isAvailable(new Date('2026-11-29T15:00:00Z'), now)).toBe(false)
  })

  it('accepts the ISO strings Postgres returns', () => {
    expect(isAvailable('2026-11-29T18:00:00+00:00', now)).toBe(true)
  })

  it('an invalid string is not available', () => {
    expect(isAvailable('not-a-date', now)).toBe(false)
  })
})

describe('isAvailabilityOption', () => {
  it('accepts only the four options', () => {
    expect(['1h', '2h', '4h', 'until-shift-change'].every(isAvailabilityOption)).toBe(true)
    expect(isAvailabilityOption('off')).toBe(false)
    expect(isAvailabilityOption(null)).toBe(false)
  })
})
