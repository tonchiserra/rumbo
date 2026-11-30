import { shiftRange, type Shift, type ShiftConfig, type ShiftPeriod } from './shifts'

export function periodLabel(period: ShiftPeriod): 'Día' | 'Noche' {
  return period === 'day' ? 'Día' : 'Noche'
}

export type ShiftStatus = 'past' | 'current' | 'upcoming'

/** Where a shift stands against the one in effect: shifts are ordered by date, then day before night. */
export function shiftStatus(shift: Shift, current: Shift): ShiftStatus {
  const key = (s: Shift) => `${s.date}|${s.period === 'day' ? 0 : 1}`
  const [a, b] = [key(shift), key(current)]
  return a === b ? 'current' : a < b ? 'past' : 'upcoming'
}

export function findShift<T extends Shift>(shifts: readonly T[], shift: Shift): T | null {
  return shifts.find((s) => s.date === shift.date && s.period === shift.period) ?? null
}

export type UpcomingDutyShift = { date: string; period: ShiftPeriod; start: string; end: string }

/** A driver's shifts that end after `now` (spec 8.1: "próxima guardia"), sorted by start. */
export function upcomingDutyShifts(
  shifts: readonly (Shift & { driverId: string })[],
  driverId: string,
  now: Date,
  config: ShiftConfig,
  limit: number,
): UpcomingDutyShift[] {
  return shifts
    .filter((shift) => shift.driverId === driverId)
    .map((shift) => {
      const { start, end } = shiftRange(shift, config)
      return { date: shift.date, period: shift.period, start: start.toISOString(), end: end.toISOString() }
    })
    .filter((dutyShift) => Date.parse(dutyShift.end) > now.getTime())
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, limit)
}
