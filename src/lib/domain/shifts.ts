import { addDays, instantFromLocal, localParts, toIsoDate } from './time-zone'

export type ShiftPeriod = 'day' | 'night'
export type Shift = { date: string; period: ShiftPeriod }
export type ShiftConfig = {
  timeZone: string
  /** 'HH:MM' or 'HH:MM:SS' (Postgres returns `time` with seconds). */
  dayShiftStart: string
  nightShiftStart: string
}

export function minutesFromTime(time: string): number {
  const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(time)
  if (!match) throw new Error(`Invalid time: ${time}`)
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) throw new Error(`Invalid time: ${time}`)
  return hours * 60 + minutes
}

/**
 * Duty shift in effect at an instant (spec 8.1):
 * - before the day shift starts, it is the night shift of the previous date;
 * - between the day start and the night start, it is the day shift;
 * - from the night start on, it is today's night shift.
 */
export function currentShift(now: Date, config: ShiftConfig): Shift {
  const local = localParts(now, config.timeZone)
  const minutes = local.hour * 60 + local.minute
  const today = toIsoDate(local)
  if (minutes < minutesFromTime(config.dayShiftStart)) {
    return { date: addDays(today, -1), period: 'night' }
  }
  if (minutes < minutesFromTime(config.nightShiftStart)) {
    return { date: today, period: 'day' }
  }
  return { date: today, period: 'night' }
}

export function shiftRange(shift: Shift, config: ShiftConfig): { start: Date; end: Date } {
  const dayStart = minutesFromTime(config.dayShiftStart)
  const nightStart = minutesFromTime(config.nightShiftStart)
  if (shift.period === 'day') {
    return {
      start: instantFromLocal(shift.date, dayStart, config.timeZone),
      end: instantFromLocal(shift.date, nightStart, config.timeZone),
    }
  }
  return {
    start: instantFromLocal(shift.date, nightStart, config.timeZone),
    end: instantFromLocal(addDays(shift.date, 1), dayStart, config.timeZone),
  }
}

export function nextShift(shift: Shift): Shift {
  return shift.period === 'day'
    ? { date: shift.date, period: 'night' }
    : { date: addDays(shift.date, 1), period: 'day' }
}

export function nextShiftChange(now: Date, config: ShiftConfig): Date {
  return shiftRange(currentShift(now, config), config).end
}
