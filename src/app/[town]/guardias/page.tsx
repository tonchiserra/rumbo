import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { PageTransition } from '@/components/page-transition'
import { Skeleton } from '@/components/skeleton'
import { getDutyShifts } from '@/lib/data/duty-shifts'
import { getTownOrNotFound } from '@/lib/data/towns'
import type { PublicDutyShift } from '@/lib/data/types'
import { addMonths, daysOfMonth, isValidMonth, monthName, monthOfDate, monthRange } from '@/lib/domain/calendar'
import { callLink } from '@/lib/domain/contact'
import { periodLabel } from '@/lib/domain/duty-shifts'
import { capitalize } from '@/lib/domain/format'
import { currentShift, type Shift, type ShiftPeriod } from '@/lib/domain/shifts'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Guardias' }

type Props = PageProps<'/[town]/guardias'>

export default function DutyShiftsPage({ params, searchParams }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Guardias</h1>
        <Suspense fallback={<Skeleton className="h-[32rem]" />}>
          <MonthCalendar params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

const WEEKDAY = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' })

async function MonthCalendar({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ town: slug }, search] = await Promise.all([params, searchParams])
  const town = await getTownOrNotFound(slug)

  const now = await serverNow()
  const current = currentShift(now, town.config)
  const month = isValidMonth(search.mes) ? search.mes : monthOfDate(current.date)

  const { from, to } = monthRange(month)
  const shifts = await getDutyShifts({ id: town.id, slug: town.slug }, from, to)
  const days = daysOfMonth(month, shifts)
  const base = `/${town.slug}/guardias`

  return (
    <section aria-labelledby="month-title" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Link href={`${base}?mes=${addMonths(month, -1)}`} scroll={false} className="px-2 py-2 text-sm underline">
          <span aria-hidden="true">← </span>
          <span className="sr-only">Mes anterior: </span>
          {capitalize(monthName(addMonths(month, -1)))}
        </Link>
        <h2 id="month-title" className="text-lg font-semibold">
          {capitalize(monthName(month))}
        </h2>
        <Link href={`${base}?mes=${addMonths(month, 1)}`} scroll={false} className="px-2 py-2 text-sm underline">
          <span className="sr-only">Mes siguiente: </span>
          {capitalize(monthName(addMonths(month, 1)))}
          <span aria-hidden="true"> →</span>
        </Link>
      </div>

      {shifts.length === 0 ? (
        <EmptyState title="Todavía no se cargaron las guardias de este mes" />
      ) : (
        <ol className="flex flex-col divide-y divide-black/10 rounded-2xl border border-black/10">
          {days.map(({ date, dayOfMonth, shifts: ofTheDay }) => (
            <li key={date} className="flex gap-3 px-3 py-2">
              <p className="w-12 shrink-0 text-sm">
                <span className="block capitalize opacity-80">{WEEKDAY.format(new Date(`${date}T12:00:00Z`))}</span>
                <span className="text-lg font-semibold">{dayOfMonth}</span>
              </p>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <PeriodRow shift={ofTheDay.day} period="day" date={date} current={current} />
                <PeriodRow shift={ofTheDay.night} period="night" date={date} current={current} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function PeriodRow({
  shift,
  period,
  date,
  current,
}: {
  shift: PublicDutyShift | null
  period: ShiftPeriod
  date: string
  current: Shift
}) {
  const isCurrent = current.date === date && current.period === period
  return (
    <p
      aria-current={isCurrent ? 'true' : undefined}
      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm aria-[current=true]:bg-accent/10 aria-[current=true]:font-semibold"
    >
      <span className="min-w-0">
        <span className="opacity-80">{periodLabel(period)}: </span>
        {shift ? shift.name : 'Sin cargar'}
        {isCurrent ? <span className="ml-2 rounded bg-accent px-1.5 text-white">Ahora</span> : null}
      </span>
      {shift ? (
        <a href={callLink(shift.phone)} className="shrink-0 rounded-md border border-accent bg-background px-2 py-1 text-accent">
          Llamar<span className="sr-only"> a {shift.name}</span>
        </a>
      ) : null}
    </p>
  )
}
