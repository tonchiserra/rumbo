import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { DutyGrid } from '@/components/admin/duty-grid'
import { Icon } from '@/components/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { adminContext } from '@/lib/admin/context'
import { listAdminDrivers } from '@/lib/admin/drivers'
import { listDutyShiftRecords } from '@/lib/admin/duty-shifts'
import { unwrap } from '@/lib/admin/query'
import { addMonths, isValidMonth, monthName, monthOfDate, monthRange } from '@/lib/domain/calendar'
import { buildDutyGrid, copyPreviousMonth, periodHours } from '@/lib/domain/duty-grid'
import { periodLabel } from '@/lib/domain/duty-shifts'
import { capitalize, longDate } from '@/lib/domain/format'
import { currentShift, shiftRange } from '@/lib/domain/shifts'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Guardias' }

const BASE = '/admin/guardias'
const MONTH_LINK_CLASS = 'flex min-h-11 items-center gap-1 px-2 text-sm font-semibold text-accent-ink'

type Props = PageProps<'/admin/guardias'>

export default function AdminDutyShiftsPage({ searchParams }: Props) {
  return (
    <div className="flex flex-col gap-4 py-4">
      <h1 className="text-4xl font-bold tracking-tight">Guardias</h1>
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <DutyShiftsContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function DutyShiftsContent({ searchParams }: Pick<Props, 'searchParams'>) {
  const { supabase, town } = await adminContext(BASE)
  const [search, now] = await Promise.all([searchParams, serverNow()])
  // Same default as the public calendar: before 06:00 on day 1 it is still the previous month's last night.
  const current = currentShift(now, town.config)
  const currentMonth = monthOfDate(current.date)
  const month = isValidMonth(search.mes) ? search.mes : currentMonth
  const previous = addMonths(month, -1)
  const following = addMonths(month, 1)

  const [driverRead, shiftRead] = await Promise.all([
    listAdminDrivers(supabase, town.id, now),
    // The previous month too: "Copiar mes anterior" reads its shifts.
    listDutyShiftRecords(supabase, town.id, monthRange(previous).from, monthRange(month).to),
  ])
  const drivers = unwrap(driverRead, 'the drivers')
  const shifts = unwrap(shiftRead, 'the duty shifts')
  const active = drivers.filter((driver) => driver.status === 'active')
  const days = buildDutyGrid(month, shifts, drivers, current)
  const copyCount = copyPreviousMonth(month, shifts, new Set(active.map((driver) => driver.id))).length
  const hours = periodHours(town.config)
  const currentSlot = days.find((day) => day.date === current.date)?.slots[current.period] ?? null

  return (
    <>
      {month === currentMonth ? (
        <section aria-labelledby="current-title" className="flex flex-col gap-1 rounded-2xl border border-accent p-4">
          <h2 id="current-title" className="text-sm font-semibold">
            Turno actual
          </h2>
          <p className="text-xl font-semibold">{currentSlot?.driverName ?? 'Sin guardia asignada'}</p>
          {currentSlot?.needsAttention ? <p className="text-sm font-semibold">Está suspendido: reasigná el turno.</p> : null}
          <p className="text-sm">
            {`Turno ${periodLabel(current.period).toLowerCase()} del ${longDate(shiftRange(current, town.config).start, town.config.timeZone)}, ${hours[current.period]}.`}
          </p>
          <a href={`#dia-${current.date}`} className="flex min-h-11 items-center text-sm font-semibold text-accent-ink">
            Ir al turno actual en la grilla
          </a>
        </section>
      ) : (
        <p>
          <Link href={BASE} className="flex min-h-11 items-center text-sm font-semibold text-accent-ink">
            Volver al mes actual
          </Link>
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <Link href={`${BASE}?mes=${previous}`} scroll={false} className={MONTH_LINK_CLASS}>
          <Icon name="arrowLeft" className="size-5" />
          <span className="sr-only">Mes anterior: </span>
          {capitalize(monthName(previous))}
        </Link>
        <h2 className="text-xl font-semibold">{capitalize(monthName(month))}</h2>
        <Link href={`${BASE}?mes=${following}`} scroll={false} className={MONTH_LINK_CLASS}>
          <span className="sr-only">Mes siguiente: </span>
          {capitalize(monthName(following))}
          <Icon name="arrowRight" className="size-5" />
        </Link>
      </div>

      {/* key: another month starts with a clean grid (no open sheet, notice or result from the previous one). */}
      <DutyGrid
        key={month}
        month={month}
        days={days}
        drivers={active.map(({ id, name }) => ({ id, name }))}
        hours={hours}
        previousMonthName={monthName(previous)}
        copyCount={copyCount}
      />

      <p className="text-sm">
        <Link href={`/${town.slug}/guardias?mes=${month}`} className="flex min-h-11 items-center font-semibold text-accent-ink">
          Ver este mes en el sitio
        </Link>
      </p>
    </>
  )
}
