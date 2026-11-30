import { cn } from '@/components/ui/cn'
import { type BusConnection, clockText, durationText } from '@/lib/domain/bus-schedules'

/**
 * One departure as a row: leaves → arrives in the display face with the duration on the right, and
 * the company and route below. `gone` mutes a departure that already left today (full timetable).
 */
export function DepartureRow({ departure, gone = false }: { departure: BusConnection; gone?: boolean }) {
  return (
    <li className={cn('flex flex-col gap-0.5 px-4 py-3', gone && 'text-muted')}>
      <p className="flex items-baseline justify-between gap-3">
        <span className="flex items-baseline gap-1.5 font-display tabular-nums">
          <span className="text-lg font-bold">{clockText(departure.from.minutes)}</span>
          <span aria-hidden="true" className="text-muted">
            →
          </span>
          <span className="sr-only"> llega a las </span>
          <span className="font-semibold">{clockText(departure.to.minutes)}</span>
        </span>
        <span className="shrink-0 text-xs text-muted">{durationText(departure.to.minutes - departure.from.minutes)}</span>
      </p>
      <p className="truncate text-sm text-muted">
        <span className={cn('font-medium', !gone && 'text-foreground')}>{departure.company}</span>
        {departure.route ? ` · ${departure.route}` : null}
      </p>
      {departure.notes ? <p className="text-xs text-muted">{departure.notes}</p> : null}
    </li>
  )
}
