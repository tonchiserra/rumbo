export type LocalDate = { year: number; month: number; day: number }
export type LocalParts = LocalDate & { hour: number; minute: number }

const formatters = new Map<string, Intl.DateTimeFormat>()

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    formatters.set(timeZone, formatter)
  }
  return formatter
}

/** Wall-clock date and time of an instant in a time zone. */
export function localParts(instant: Date, timeZone: string): LocalParts {
  const parts = partsFormatter(timeZone).formatToParts(instant)
  const value = (type: Intl.DateTimeFormatPartTypes): number => {
    const part = parts.find((p) => p.type === type)
    if (!part) throw new Error(`Missing the "${type}" part when formatting the date`)
    return Number(part.value)
  }
  return {
    year: value('year'),
    month: value('month'),
    day: value('day'),
    hour: value('hour'),
    minute: value('minute'),
  }
}

export function toIsoDate({ year, month, day }: LocalDate): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function fromIsoDate(isoDate: string): LocalDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) throw new Error(`Invalid date: ${isoDate}`)
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

export function addDays(isoDate: string, days: number): string {
  const { year, month, day } = fromIsoDate(isoDate)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return toIsoDate({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() })
}

/** Difference in minutes between the time zone and UTC at that instant (Argentina: -180). */
export function offsetMinutes(instant: Date, timeZone: string): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(instant)
    .find((p) => p.type === 'timeZoneName')?.value
  if (!name || name === 'GMT') return 0
  const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(name)
  if (!match) throw new Error(`Unrecognized offset: ${name}`)
  const sign = match[1] === '-' ? -1 : 1
  return sign * (Number(match[2]) * 60 + Number(match[3]))
}

/** UTC instant for a wall-clock date and time (in minutes since 00:00) in a time zone. */
export function instantFromLocal(isoDate: string, minutesOfDay: number, timeZone: string): Date {
  const { year, month, day } = fromIsoDate(isoDate)
  const asIfUtc = Date.UTC(year, month - 1, day, 0, minutesOfDay)
  const approximate = asIfUtc - offsetMinutes(new Date(asIfUtc), timeZone) * 60_000
  // Second pass: corrects the result if the offset changes between the approximation and the result (DST).
  const corrected = asIfUtc - offsetMinutes(new Date(approximate), timeZone) * 60_000
  return new Date(corrected)
}
