import { describe, expect, it } from 'vitest'
import { findShift, periodLabel, shiftStatus, upcomingDutyShifts } from './duty-shifts'

describe('periodLabel', () => {
  it('names each period', () => {
    expect(periodLabel('day')).toBe('Día')
    expect(periodLabel('night')).toBe('Noche')
  })
})

describe('shiftStatus', () => {
  const current = { date: '2026-11-30', period: 'day' } as const

  it('marks the shift in effect', () => {
    expect(shiftStatus({ date: '2026-11-30', period: 'day' }, current)).toBe('current')
  })

  it('puts the night of the same date after the day', () => {
    expect(shiftStatus({ date: '2026-11-30', period: 'night' }, current)).toBe('upcoming')
    expect(shiftStatus({ date: '2026-11-30', period: 'day' }, { date: '2026-11-30', period: 'night' })).toBe('past')
  })

  it('compares dates across months', () => {
    expect(shiftStatus({ date: '2026-11-29', period: 'night' }, current)).toBe('past')
    expect(shiftStatus({ date: '2026-12-01', period: 'day' }, current)).toBe('upcoming')
  })
})

describe('findShift', () => {
  const shifts = [
    { date: '2026-12-01', period: 'day' as const, name: 'Ana' },
    { date: '2026-12-01', period: 'night' as const, name: 'Bruno' },
  ]

  it('finds the shift by date and period', () => {
    expect(findShift(shifts, { date: '2026-12-01', period: 'night' })?.name).toBe('Bruno')
  })

  it('returns null if the shift is not loaded', () => {
    expect(findShift(shifts, { date: '2026-12-02', period: 'day' })).toBeNull()
  })
})

describe('upcomingDutyShifts', () => {
  const CONFIG = { timeZone: 'America/Argentina/Buenos_Aires', dayShiftStart: '06:00', nightShiftStart: '22:00' }
  const SHIFTS = [
    { date: '2026-12-02', period: 'night' as const, driverId: 'a' },
    { date: '2026-11-30', period: 'night' as const, driverId: 'a' }, // ended on 12/1 at 06:00
    { date: '2026-12-01', period: 'day' as const, driverId: 'a' }, // in progress
    { date: '2026-12-01', period: 'night' as const, driverId: 'b' },
  ]
  const NOON_OF_THE_1ST = new Date('2026-12-01T15:00:00Z') // 12:00 in Argentina

  it("returns the driver's shifts that have not ended yet, sorted, with start and end", () => {
    expect(upcomingDutyShifts(SHIFTS, 'a', NOON_OF_THE_1ST, CONFIG, 5)).toEqual([
      { date: '2026-12-01', period: 'day', start: '2026-12-01T09:00:00.000Z', end: '2026-12-02T01:00:00.000Z' },
      { date: '2026-12-02', period: 'night', start: '2026-12-03T01:00:00.000Z', end: '2026-12-03T09:00:00.000Z' },
    ])
  })

  it('respects the limit', () => {
    expect(upcomingDutyShifts(SHIFTS, 'a', NOON_OF_THE_1ST, CONFIG, 1)).toHaveLength(1)
  })

  it('returns nothing for a driver without shifts', () => {
    expect(upcomingDutyShifts(SHIFTS, 'z', NOON_OF_THE_1ST, CONFIG, 5)).toEqual([])
  })
})
