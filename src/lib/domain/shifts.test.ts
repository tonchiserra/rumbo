import { describe, expect, it } from 'vitest'
import { currentShift, minutesFromTime, nextShift, nextShiftChange, shiftRange, type ShiftConfig } from './shifts'

const TOTORAS: ShiftConfig = {
  timeZone: 'America/Argentina/Buenos_Aires',
  dayShiftStart: '06:00',
  nightShiftStart: '22:00',
}

describe('currentShift', () => {
  it.each([
    ['2026-11-29T08:59:00Z', '05:59: night of the previous day', { date: '2026-11-28', period: 'night' }],
    ['2026-11-29T09:00:00Z', '06:00: the day starts', { date: '2026-11-29', period: 'day' }],
    ['2026-11-30T00:59:00Z', '21:59: still day', { date: '2026-11-29', period: 'day' }],
    ['2026-11-30T01:00:00Z', '22:00: the night starts', { date: '2026-11-29', period: 'night' }],
    ['2026-11-30T02:59:00Z', '23:59: night', { date: '2026-11-29', period: 'night' }],
    ['2026-11-30T03:00:00Z', '00:00: night of the previous day', { date: '2026-11-29', period: 'night' }],
    ['2026-12-01T03:30:00Z', 'month change', { date: '2026-11-30', period: 'night' }],
    ['2027-01-01T05:00:00Z', 'year change', { date: '2026-12-31', period: 'night' }],
  ] as const)('%s (%s)', (instant, _description, expected) => {
    expect(currentShift(new Date(instant), TOTORAS)).toEqual(expected)
  })

  it('accepts times with seconds (Postgres format)', () => {
    const withSeconds = { ...TOTORAS, dayShiftStart: '06:00:00', nightShiftStart: '22:00:00' }
    expect(currentShift(new Date('2026-11-29T09:00:00Z'), withSeconds)).toEqual({ date: '2026-11-29', period: 'day' })
  })

  it('respects the shift times configured per town', () => {
    const otherTown = { ...TOTORAS, dayShiftStart: '07:00', nightShiftStart: '21:00' }
    expect(currentShift(new Date('2026-11-29T09:30:00Z'), otherTown)).toEqual({ date: '2026-11-28', period: 'night' })
    expect(currentShift(new Date('2026-11-29T10:00:00Z'), otherTown)).toEqual({ date: '2026-11-29', period: 'day' })
  })
})

describe('shiftRange', () => {
  it('the day shift runs from 06:00 to 22:00 on the same date', () => {
    const range = shiftRange({ date: '2026-11-29', period: 'day' }, TOTORAS)
    expect(range.start.toISOString()).toBe('2026-11-29T09:00:00.000Z')
    expect(range.end.toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('the night shift runs from 22:00 to 06:00 the next day', () => {
    const range = shiftRange({ date: '2026-11-29', period: 'night' }, TOTORAS)
    expect(range.start.toISOString()).toBe('2026-11-30T01:00:00.000Z')
    expect(range.end.toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })
})

describe('nextShift', () => {
  it('after the day comes the night of the same date', () => {
    expect(nextShift({ date: '2026-11-29', period: 'day' })).toEqual({ date: '2026-11-29', period: 'night' })
  })

  it('after the night comes the next day', () => {
    expect(nextShift({ date: '2026-11-30', period: 'night' })).toEqual({ date: '2026-12-01', period: 'day' })
  })
})

describe('nextShiftChange', () => {
  it('at noon, the next change is at 22:00', () => {
    expect(nextShiftChange(new Date('2026-11-29T15:00:00Z'), TOTORAS).toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('at 23:00, the next change is at 06:00', () => {
    expect(nextShiftChange(new Date('2026-11-30T02:00:00Z'), TOTORAS).toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })
})

describe('minutesFromTime', () => {
  it('converts HH:MM to minutes', () => {
    expect(minutesFromTime('22:30')).toBe(22 * 60 + 30)
  })

  it.each(['24:00', '6:00', 'abc', '12:60'])('rejects "%s"', (time) => {
    expect(() => minutesFromTime(time)).toThrow('Invalid time')
  })
})
