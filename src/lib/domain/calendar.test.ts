import { describe, expect, it } from 'vitest'
import { addMonths, daysOfMonth, isValidMonth, monthName, monthOfDate, monthRange } from './calendar'

describe('isValidMonth', () => {
  it.each(['2026-01', '2026-12'])('accepts %s', (month) => {
    expect(isValidMonth(month)).toBe(true)
  })

  it('rejects anything that is not a YYYY-MM month', () => {
    // A loop and not it.each: it.each spreads arrays as arguments.
    for (const value of [undefined, '', '2026-13', '2026-00', '2026-1', '26-01', ['2026-01']]) {
      expect(isValidMonth(value)).toBe(false)
    }
  })
})

describe('monthOfDate and addMonths', () => {
  it('takes the month of a date', () => {
    expect(monthOfDate('2026-12-31')).toBe('2026-12')
  })

  it('adds and subtracts months across years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(addMonths('2026-05', 0)).toBe('2026-05')
  })
})

describe('monthRange', () => {
  it('goes from the first to the last day', () => {
    expect(monthRange('2026-11')).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(monthRange('2026-02')).toEqual({ from: '2026-02-01', to: '2026-02-28' })
    expect(monthRange('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
  })
})

describe('monthName', () => {
  it('names the month in Spanish with the year', () => {
    expect(monthName('2026-12')).toMatch(/^diciembre.*2026$/)
  })
})

describe('daysOfMonth', () => {
  it('builds one day per date and puts each shift in its period', () => {
    const shifts = [
      { date: '2026-02-01', period: 'night' as const, name: 'Bruno' },
      { date: '2026-02-01', period: 'day' as const, name: 'Ana' },
      { date: '2026-02-28', period: 'day' as const, name: 'Carla' },
      { date: '2026-03-01', period: 'day' as const, name: 'Outside the month' },
    ]
    const days = daysOfMonth('2026-02', shifts)
    expect(days).toHaveLength(28)
    expect(days[0]).toEqual({
      date: '2026-02-01',
      dayOfMonth: 1,
      shifts: { day: shifts[1], night: shifts[0] },
    })
    expect(days[1]?.shifts).toEqual({ day: null, night: null })
    expect(days[27]?.shifts.day?.name).toBe('Carla')
  })
})
