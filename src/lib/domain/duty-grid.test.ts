import { describe, expect, it } from 'vitest'
import {
  buildDutyGrid,
  copyPreviousMonth,
  copySourceDate,
  dayLabel,
  nextSlot,
  periodHours,
  previousSlot,
  shiftCounts,
  shiftsText,
  slotOf,
  unfilledSlots,
  withAssignment,
  type DutyShiftRecord,
  type GridDriver,
} from './duty-grid'

const ANA = '00000000-0000-4000-8000-00000000000a'
const BRUNO = '00000000-0000-4000-8000-00000000000b'
const SARA = '00000000-0000-4000-8000-00000000000c'
const DRIVERS: GridDriver[] = [
  { id: ANA, name: 'Ana Pérez', status: 'active' },
  { id: BRUNO, name: 'Bruno Gómez', status: 'active' },
  { id: SARA, name: 'Sara Sosa', status: 'suspended' },
]
// December 2026 has 31 days and starts on a Tuesday; November 2026 has 30.
const SHIFTS: DutyShiftRecord[] = [
  { date: '2026-12-01', period: 'day', driverId: ANA },
  { date: '2026-12-01', period: 'night', driverId: SARA },
  { date: '2026-11-30', period: 'night', driverId: BRUNO }, // outside the month
]
const NIGHT_OF_THE_1ST = { date: '2026-12-01', period: 'night' as const }

describe('dayLabel', () => {
  it('names a calendar date in Spanish, without depending on the time zone', () => {
    expect(dayLabel('2026-12-01')).toBe('Martes 1 de diciembre')
    expect(dayLabel('2027-01-31')).toBe('Domingo 31 de enero')
  })
})

describe('buildDutyGrid', () => {
  const days = buildDutyGrid('2026-12', SHIFTS, DRIVERS, NIGHT_OF_THE_1ST)

  it('builds one row per day with the shift of each period', () => {
    expect(days).toHaveLength(31)
    expect(days[0]).toMatchObject({ date: '2026-12-01', dayOfMonth: 1, label: 'Martes 1 de diciembre', weekday: 'mar', weekend: false })
    expect(days[0]?.slots.day).toEqual({
      date: '2026-12-01',
      period: 'day',
      driverId: ANA,
      driverName: 'Ana Pérez',
      needsAttention: false,
      isCurrent: false,
      pending: false,
    })
    expect(days[1]?.slots).toMatchObject({ day: { driverId: null, driverName: null }, night: { driverId: null } })
  })

  it('marks the slot in effect and the slots of drivers who are no longer active', () => {
    expect(days[0]?.current).toBe(true)
    expect(days[0]?.slots.night).toMatchObject({ driverName: 'Sara Sosa', needsAttention: true, isCurrent: true })
    expect(days[1]?.current).toBe(false)
  })

  it('marks the weekends', () => {
    expect(days.filter((day) => day.weekend).map((day) => day.dayOfMonth)).toEqual([5, 6, 12, 13, 19, 20, 26, 27])
  })

  it('counts as unfilled the empty slots and those that need a new driver', () => {
    expect(unfilledSlots(days)).toBe(61)
  })

  it('finds a slot of the month', () => {
    expect(slotOf(days, { date: '2026-12-01', period: 'day' })?.driverName).toBe('Ana Pérez')
    expect(slotOf(days, { date: '2027-01-01', period: 'day' })).toBeNull()
  })
})

describe('nextSlot and previousSlot', () => {
  it('go day → night → next day without leaving the month', () => {
    expect(nextSlot({ date: '2026-12-01', period: 'day' }, '2026-12')).toEqual({ date: '2026-12-01', period: 'night' })
    expect(nextSlot({ date: '2026-12-01', period: 'night' }, '2026-12')).toEqual({ date: '2026-12-02', period: 'day' })
    expect(nextSlot({ date: '2026-12-31', period: 'night' }, '2026-12')).toBeNull()
  })

  it('go back the same way', () => {
    expect(previousSlot({ date: '2026-12-02', period: 'day' }, '2026-12')).toEqual({ date: '2026-12-01', period: 'night' })
    expect(previousSlot({ date: '2026-12-01', period: 'night' }, '2026-12')).toEqual({ date: '2026-12-01', period: 'day' })
    expect(previousSlot({ date: '2026-12-01', period: 'day' }, '2026-12')).toBeNull()
  })
})

describe('withAssignment and shiftCounts', () => {
  const days = buildDutyGrid('2026-12', SHIFTS, DRIVERS, NIGHT_OF_THE_1ST)

  it('changes only the assigned slot and marks it pending', () => {
    const next = withAssignment(days, { date: '2026-12-01', period: 'night', driverId: BRUNO, driverName: 'Bruno Gómez' })
    expect(next[0]?.slots.night).toMatchObject({ driverId: BRUNO, driverName: 'Bruno Gómez', needsAttention: false, pending: true })
    expect(next[0]?.slots.day).toBe(days[0]?.slots.day)
    expect(next[1]).toBe(days[1])
  })

  it('clears a slot', () => {
    const next = withAssignment(days, { date: '2026-12-01', period: 'day', driverId: null, driverName: null })
    expect(next[0]?.slots.day).toMatchObject({ driverId: null, driverName: null, pending: true })
  })

  it('counts the shifts of each driver in the month', () => {
    const next = withAssignment(days, { date: '2026-12-02', period: 'day', driverId: ANA, driverName: 'Ana Pérez' })
    expect(shiftCounts(next)).toEqual(new Map([[ANA, 2], [SARA, 1]]))
  })

  it('writes the number of shifts', () => {
    expect(shiftsText(1)).toBe('1 turno')
    expect(shiftsText(0)).toBe('0 turnos')
    expect(shiftsText(12)).toBe('12 turnos')
  })
})

describe('copySourceDate', () => {
  it('takes the same weekday four weeks earlier, or five for days 29 to 31', () => {
    for (const [date, source] of [
      ['2026-12-01', '2026-11-03'],
      ['2026-12-28', '2026-11-30'],
      ['2026-12-29', '2026-11-24'],
      ['2026-12-31', '2026-11-26'],
      ['2027-01-05', '2026-12-08'],
      ['2027-03-01', '2027-02-01'],
    ] as const) {
      expect(copySourceDate(date)).toBe(source)
    }
  })
})

describe('copyPreviousMonth', () => {
  const ACTIVE = new Set([ANA, BRUNO])

  it('fills only the empty slots, from active drivers', () => {
    const shifts: DutyShiftRecord[] = [
      { date: '2026-11-30', period: 'day', driverId: ANA }, // → December 28
      { date: '2026-11-30', period: 'night', driverId: BRUNO }, // December 28 night is already loaded
      { date: '2026-11-24', period: 'night', driverId: ANA }, // → December 22, and December 29 five weeks later
      { date: '2026-11-03', period: 'day', driverId: SARA }, // → December 1, but Sara is suspended
      { date: '2026-11-02', period: 'day', driverId: BRUNO }, // no date of December copies November 2
      { date: '2026-12-28', period: 'night', driverId: ANA },
    ]
    expect(copyPreviousMonth('2026-12', shifts, ACTIVE)).toEqual([
      { date: '2026-12-22', period: 'night', driverId: ANA },
      { date: '2026-12-28', period: 'day', driverId: ANA },
      { date: '2026-12-29', period: 'night', driverId: ANA },
    ])
  })

  it('copies nothing when the previous month is empty', () => {
    expect(copyPreviousMonth('2026-12', [{ date: '2026-12-01', period: 'day', driverId: ANA }], ACTIVE)).toEqual([])
  })

  it('crosses the year', () => {
    expect(copyPreviousMonth('2027-01', [{ date: '2026-12-08', period: 'night', driverId: BRUNO }], ACTIVE)).toEqual([
      { date: '2027-01-05', period: 'night', driverId: BRUNO },
    ])
  })
})

describe('periodHours', () => {
  it('says when each period starts and ends; the night ends the next day', () => {
    expect(periodHours({ dayShiftStart: '06:00:00', nightShiftStart: '22:00:00' })).toEqual({
      day: 'de 06:00 a 22:00',
      night: 'de 22:00 a 06:00 del día siguiente',
    })
  })
})
