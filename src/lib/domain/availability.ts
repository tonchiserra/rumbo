import { nextShiftChange, type ShiftConfig } from './shifts'

export const AVAILABILITY_OPTIONS = ['1h', '2h', '4h', 'until-shift-change'] as const
export type AvailabilityOption = (typeof AVAILABILITY_OPTIONS)[number]

export const MAX_AVAILABILITY_MS = 12 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

/** Until when a driver stays available for the chosen option (spec 8.2). At most 12 h. */
export function computeAvailableUntil(option: AvailabilityOption, now: Date, config: ShiftConfig): Date {
  const start = now.getTime()
  let until: number
  switch (option) {
    case '1h':
      until = start + HOUR_MS
      break
    case '2h':
      until = start + 2 * HOUR_MS
      break
    case '4h':
      until = start + 4 * HOUR_MS
      break
    case 'until-shift-change':
      until = nextShiftChange(now, config).getTime()
      break
  }
  return new Date(Math.min(until, start + MAX_AVAILABILITY_MS))
}

export function isAvailable(availableUntil: Date | string | null, now: Date): boolean {
  if (availableUntil === null) return false
  const instant = typeof availableUntil === 'string' ? Date.parse(availableUntil) : availableUntil.getTime()
  return Number.isFinite(instant) && instant > now.getTime()
}

export function isAvailabilityOption(value: unknown): value is AvailabilityOption {
  return typeof value === 'string' && (AVAILABILITY_OPTIONS as readonly string[]).includes(value)
}
