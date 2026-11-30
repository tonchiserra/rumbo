import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ContactIconButtons } from '@/components/contact-buttons'
import { Icon } from '@/components/icon'
import { PageTransition } from '@/components/page-transition'
import { Badge } from '@/components/ui/badge'
import { cardStyles } from '@/components/ui/card'
import { cn } from '@/components/ui/cn'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { APP_NAME } from '@/lib/config/app'
import { getDutyShifts } from '@/lib/data/duty-shifts'
import { getTownOrNotFound } from '@/lib/data/towns'
import type { PublicDutyShift } from '@/lib/data/types'
import { type CalendarDay, daysOfMonth, monthName, monthOfDate, monthRange } from '@/lib/domain/calendar'
import { contactMessage } from '@/lib/domain/contact'
import { periodLabel, shiftStatus, type ShiftStatus } from '@/lib/domain/duty-shifts'
import { capitalize, shortTime } from '@/lib/domain/format'
import { currentShift, type Shift, type ShiftConfig, type ShiftPeriod, shiftRange } from '@/lib/domain/shifts'
import { localParts, toIsoDate } from '@/lib/domain/time-zone'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Guardias' }

type Props = PageProps<'/[town]/guardias'>

export default function DutyShiftsPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-5">
        <h1 className="sr-only">Guardias</h1>
        <Suspense fallback={<CalendarSkeleton />}>
          <MonthCalendar params={params} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

function CalendarSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="mb-2 h-12 w-56 rounded-2xl" />
      <Skeleton className="h-32" />
      <Skeleton className="h-29 rounded-2xl" />
      <Skeleton className="h-29 rounded-2xl" />
    </div>
  )
}

const WEEKDAY = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' })
const FULL_DATE = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', timeZone: 'UTC' })
const PERIOD_ICON = { day: 'sun', night: 'moon' } as const
const PERIOD_ICON_COLOR = { day: 'text-amber-500', night: 'text-indigo-500 dark:text-indigo-400' } as const

/**
 * Always the month of the shift in effect (no month navigation), every day in order. The day of the
 * shift in effect is colored; the shifts already over are muted and have no contact buttons.
 */
async function MonthCalendar({ params }: Pick<Props, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)

  const now = await serverNow()
  const current = currentShift(now, town.config)
  // Before the day shift starts, the shift in effect is still yesterday's night: "Hoy" is the calendar date.
  const today = toIsoDate(localParts(now, town.config.timeZone))
  const month = monthOfDate(current.date)
  const { from, to } = monthRange(month)
  const shifts = await getDutyShifts({ id: town.id, slug: town.slug }, from, to)
  const days = daysOfMonth(month, shifts)

  return (
    <section aria-labelledby="month-title" className="flex flex-col gap-4">
      <header className="flex flex-col gap-1.5">
        <h2 id="month-title" className="text-2xl font-bold tracking-tight">
          {capitalize(monthName(month))}
        </h2>
        <Legend config={town.config} date={current.date} />
      </header>

      {shifts.length === 0 ? (
        <EmptyState icon="calendar" title="Todavía no se cargaron las guardias de este mes" />
      ) : (
        <ol className="flex flex-col gap-2 @2xl:grid @2xl:grid-cols-2">
          {days.map((day) => (
            <DayCard key={day.date} day={day} current={current} today={day.date === today} />
          ))}
        </ol>
      )}
    </section>
  )
}

/** The hours of each period, once for the whole month (they are the same every day). */
function Legend({ config, date }: { config: ShiftConfig; date: string }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted tabular-nums">
      {(['day', 'night'] as const).map((period) => {
        const { start, end } = shiftRange({ date, period }, config)
        return (
          <li key={period} className="flex items-center gap-1.5">
            <Icon name={PERIOD_ICON[period]} className={cn('size-4', PERIOD_ICON_COLOR[period])} />
            <span className="sr-only">{periodLabel(period)}, de </span>
            {shortTime(start, config.timeZone)}
            <span aria-hidden="true">–</span>
            <span className="sr-only"> a </span>
            {shortTime(end, config.timeZone)}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * One day: date on the left, then its two shifts. The day of the shift in effect is the colored card
 * (soft orange, lifted); a day that is over is muted.
 */
function DayCard({ day, current, today }: { day: CalendarDay<PublicDutyShift>; current: Shift; today: boolean }) {
  const active = day.date === current.date
  const over = shiftStatus({ date: day.date, period: 'night' }, current) === 'past'
  return (
    <li
      className={cardStyles({
        padding: 'sm',
        elevation: active ? 'card' : 'row',
        tone: active ? 'accent' : 'surface',
        className: 'flex gap-4',
      })}
    >
      <DateLabel day={day} today={today} tone={active ? 'active' : over ? 'over' : 'ahead'} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {(['day', 'night'] as const).map((period) => (
          <ShiftLine
            key={period}
            period={period}
            shift={day.shifts[period]}
            status={shiftStatus({ date: day.date, period }, current)}
            onColor={active}
          />
        ))}
      </div>
    </li>
  )
}

const DATE_TONE = { active: 'text-accent-ink', ahead: 'text-foreground', over: 'text-muted' } as const

function DateLabel({ day, today, tone }: { day: CalendarDay<PublicDutyShift>; today: boolean; tone: keyof typeof DATE_TONE }) {
  const noon = new Date(`${day.date}T12:00:00Z`)
  return (
    <time
      dateTime={day.date}
      aria-label={today ? `Hoy, ${FULL_DATE.format(noon)}` : FULL_DATE.format(noon)}
      className={cn('flex w-10 shrink-0 flex-col items-center pt-1 leading-none', DATE_TONE[tone])}
    >
      <span className={cn('text-xs font-semibold uppercase', tone === 'ahead' && 'text-muted')}>
        {today ? 'Hoy' : WEEKDAY.format(noon).replace('.', '')}
      </span>
      <span className="mt-1 font-display text-2xl font-bold">{day.dayOfMonth}</span>
    </time>
  )
}

/**
 * One period of a day: its icon, who is on duty and, while it has not ended, WhatsApp and call as
 * icon-only buttons (strong for the shift in effect; quiet for the rest, white on the colored card).
 * The shift in effect sits on a white pill with "Ahora".
 */
function ShiftLine({
  period,
  shift,
  status,
  onColor,
}: {
  period: ShiftPeriod
  shift: PublicDutyShift | null
  status: ShiftStatus
  /** Inside the colored card. */
  onColor: boolean
}) {
  const isCurrent = status === 'current'
  return (
    <div
      aria-current={isCurrent ? 'true' : undefined}
      className={cn(
        'flex min-h-11 items-center gap-3 rounded-2xl',
        isCurrent && '-mx-2 bg-surface px-2 py-1.5 shadow-row',
      )}
    >
      <Icon
        name={PERIOD_ICON[period]}
        filled={isCurrent}
        className={cn('size-5 shrink-0', status === 'past' ? 'text-muted' : PERIOD_ICON_COLOR[period])}
      />
      <p className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className={cn('max-w-full truncate', shift ? 'font-medium' : 'text-muted', status === 'past' && 'text-muted')}>
          <span className="sr-only">{periodLabel(period)}: </span>
          {shift ? shift.name : 'Sin cargar'}
        </span>
        {isCurrent ? (
          <Badge tone="positive" live size="xs">
            Ahora
          </Badge>
        ) : null}
      </p>
      {shift && status !== 'past' ? (
        <ContactIconButtons
          name={shift.name}
          phone={shift.phone}
          whatsapp={shift.whatsapp}
          message={contactMessage({ driverName: shift.name, appName: APP_NAME })}
          tone={isCurrent ? 'strong' : onColor ? 'raised' : 'quiet'}
        />
      ) : null}
    </div>
  )
}
