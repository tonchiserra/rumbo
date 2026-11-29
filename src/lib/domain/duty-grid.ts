import { daysOfMonth, monthOfDate, monthRange } from './calendar'
import type { DriverStatus } from './driver-admin'
import { capitalize, longDate } from './format'
import { minutesFromTime, nextShift, type Shift, type ShiftConfig, type ShiftPeriod } from './shifts'
import { addDays } from './time-zone'

export const PERIODS: readonly ShiftPeriod[] = ['day', 'night']

export type DutyShiftRecord = Shift & { driverId: string }
export type GridDriver = { id: string; name: string; status: DriverStatus }

export type DutySlot = {
  date: string
  period: ShiftPeriod
  driverId: string | null
  driverName: string | null
  /** The assigned driver is not active any more (suspended): the slot needs another driver. */
  needsAttention: boolean
  /** It is the shift in effect right now (spec 8.1). */
  isCurrent: boolean
  /** Optimistic change the server has not confirmed yet. */
  pending: boolean
}

export type DutyGridDay = {
  date: string
  dayOfMonth: number
  /** "Martes 1 de diciembre" */
  label: string
  /** "mar" */
  weekday: string
  weekend: boolean
  /** The row holds the shift in effect (at 03:00 that is still the night of the previous date). */
  current: boolean
  slots: { day: DutySlot; night: DutySlot }
}

export type Assignment = Shift & { driverId: string | null; driverName: string | null }

const WEEKDAY = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' })

/** Noon UTC: a calendar date that no UTC formatter can move to another day. */
function noonUtc(date: string): Date {
  return new Date(`${date}T12:00:00Z`)
}

/** "Martes 1 de diciembre": a calendar date, no time zone involved. */
export function dayLabel(date: string): string {
  return capitalize(longDate(noonUtc(date), 'UTC'))
}

/** The month as one row per day, with both slots (empty when not loaded). `current` is the shift in effect. */
export function buildDutyGrid(
  month: string,
  shifts: readonly DutyShiftRecord[],
  drivers: readonly GridDriver[],
  current: Shift,
): DutyGridDay[] {
  const byId = new Map(drivers.map((driver) => [driver.id, driver]))
  return daysOfMonth(month, shifts).map(({ date, dayOfMonth, shifts: ofTheDay }) => {
    const slot = (period: ShiftPeriod): DutySlot => {
      const shift = ofTheDay[period]
      const driver = shift ? byId.get(shift.driverId) : undefined
      return {
        date,
        period,
        driverId: shift?.driverId ?? null,
        driverName: driver?.name ?? null,
        needsAttention: shift !== null && driver?.status !== 'active',
        isCurrent: current.date === date && current.period === period,
        pending: false,
      }
    }
    const weekday = noonUtc(date).getUTCDay()
    return {
      date,
      dayOfMonth,
      label: dayLabel(date),
      weekday: WEEKDAY.format(noonUtc(date)),
      weekend: weekday === 0 || weekday === 6,
      current: current.date === date,
      slots: { day: slot('day'), night: slot('night') },
    }
  })
}

export function slotOf(days: readonly DutyGridDay[], shift: Shift): DutySlot | null {
  return days.find((day) => day.date === shift.date)?.slots[shift.period] ?? null
}

/** Slots that still need a driver: empty, or with a driver who is no longer active. */
export function unfilledSlots(days: readonly DutyGridDay[]): number {
  return days.reduce(
    (count, day) =>
      count + PERIODS.filter((period) => day.slots[period].driverId === null || day.slots[period].needsAttention).length,
    0,
  )
}

/** Next slot of the month (day → night → next day), or null after the last night. */
export function nextSlot(shift: Shift, month: string): Shift | null {
  const next = nextShift(shift)
  return monthOfDate(next.date) === month ? next : null
}

export function previousSlot(shift: Shift, month: string): Shift | null {
  const previous: Shift =
    shift.period === 'night' ? { date: shift.date, period: 'day' } : { date: addDays(shift.date, -1), period: 'night' }
  return monthOfDate(previous.date) === month ? previous : null
}

/** Optimistic update of the grid (useOptimistic reducer): only the assigned slot changes. */
export function withAssignment(days: readonly DutyGridDay[], assignment: Assignment): DutyGridDay[] {
  return days.map((day) =>
    day.date !== assignment.date
      ? day
      : {
          ...day,
          slots: {
            ...day.slots,
            [assignment.period]: {
              ...day.slots[assignment.period],
              driverId: assignment.driverId,
              driverName: assignment.driverName,
              needsAttention: false,
              pending: true,
            },
          },
        },
  )
}

/** Shifts of each driver in the month: helps the admin share the load. */
export function shiftCounts(days: readonly DutyGridDay[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const day of days) {
    for (const period of PERIODS) {
      const driverId = day.slots[period].driverId
      if (driverId) counts.set(driverId, (counts.get(driverId) ?? 0) + 1)
    }
  }
  return counts
}

export function shiftsText(count: number): string {
  return count === 1 ? '1 turno' : `${count} turnos`
}

/**
 * Date of the previous month whose shift `date` copies (decision 2): the same weekday four weeks earlier.
 * Days 29 to 31 would land in the same month, so they go back five weeks: they repeat the sources of
 * days 22 to 24. In effect, the copy repeats the last four weeks of the previous month.
 */
export function copySourceDate(date: string): string {
  const fourWeeksEarlier = addDays(date, -28)
  return monthOfDate(fourWeeksEarlier) === monthOfDate(date) ? addDays(date, -35) : fourWeeksEarlier
}

/**
 * "Copiar mes anterior": the shifts to add to `month`. `shifts` holds the previous month and `month`.
 * Loaded slots are never overwritten and drivers who are not active today are skipped.
 */
export function copyPreviousMonth(
  month: string,
  shifts: readonly DutyShiftRecord[],
  activeDriverIds: ReadonlySet<string>,
): DutyShiftRecord[] {
  const byKey = new Map(shifts.map((shift) => [`${shift.date}|${shift.period}`, shift]))
  const { from, to } = monthRange(month)
  const copies: DutyShiftRecord[] = []
  for (let date = from; date <= to; date = addDays(date, 1)) {
    for (const period of PERIODS) {
      if (byKey.has(`${date}|${period}`)) continue
      const source = byKey.get(`${copySourceDate(date)}|${period}`)
      if (source && activeDriverIds.has(source.driverId)) copies.push({ date, period, driverId: source.driverId })
    }
  }
  return copies
}

function clock(time: string): string {
  const minutes = minutesFromTime(time)
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

/** "de 06:00 a 22:00" and "de 22:00 a 06:00 del día siguiente" (spec 7: the night ends on D+1). */
export function periodHours(config: Pick<ShiftConfig, 'dayShiftStart' | 'nightShiftStart'>): Record<ShiftPeriod, string> {
  const day = clock(config.dayShiftStart)
  const night = clock(config.nightShiftStart)
  return { day: `de ${day} a ${night}`, night: `de ${night} a ${day} del día siguiente` }
}
