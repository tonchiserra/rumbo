import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Suspense } from 'react'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { requireDriver } from '@/lib/auth/driver'
import { getDutyShifts } from '@/lib/data/duty-shifts'
import { periodLabel, upcomingDutyShifts } from '@/lib/domain/duty-shifts'
import { capitalize, longDate, shortTime } from '@/lib/domain/format'
import { currentShift } from '@/lib/domain/shifts'
import { addDays, localParts, toIsoDate } from '@/lib/domain/time-zone'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Guardias' }

/** Longest range public_duty_shifts() accepts, in days: about two months. */
const RANGE_DAYS = 62

export default function PanelDutyShiftsPage() {
  return (
    <div className="flex flex-col gap-4 py-4">
      <h1 id="duty-shifts-title" className="text-4xl font-bold tracking-tight">
        Mis guardias
      </h1>
      <p className="text-sm text-muted">Las carga la administración. Si ves un error, avisale.</p>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <DutyShifts />
      </Suspense>
    </div>
  )
}

/**
 * The driver's duty shifts for the next two months (spec 6), with the current one marked. The page is
 * dynamic anyway (it reads the session), so it uses the request time (serverNow) instead of the cached
 * reference time of the public profile. getDutyShifts includes hidden drivers and leaves out suspended ones.
 */
async function DutyShifts() {
  const [{ driver }, now] = await Promise.all([requireDriver('/panel/guardias'), serverNow()])
  const { town } = driver
  const { timeZone } = town.config
  // From yesterday: last night's shift may still be running.
  const from = addDays(toIsoDate(localParts(now, timeZone)), -1)
  const shifts = await getDutyShifts({ id: town.id, slug: town.slug }, from, addDays(from, RANGE_DAYS))
  const mine = upcomingDutyShifts(shifts, driver.id, now, town.config, shifts.length)
  const current = currentShift(now, town.config)
  const townCalendar = (
    <Link href={`/${town.slug}/guardias`} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-ink">
      Ver las guardias de todo el pueblo
    </Link>
  )

  if (mine.length === 0) {
    return (
      <>
        <EmptyState title="No tenés guardias cargadas en los próximos dos meses" />
        {townCalendar}
      </>
    )
  }

  return (
    <>
      <ol aria-labelledby="duty-shifts-title" className="grid gap-2 @2xl:grid-cols-2">
        {mine.map((shift) => {
          const isCurrent = shift.date === current.date && shift.period === current.period
          return (
            <li
              key={`${shift.date}-${shift.period}`}
              aria-current={isCurrent ? 'true' : undefined}
              className="rounded-2xl bg-surface px-4 py-3 shadow-row aria-[current=true]:bg-accent-soft aria-[current=true]:ring-2 aria-[current=true]:ring-accent"
            >
              <p className="font-medium">
                {capitalize(longDate(new Date(shift.start), timeZone))}
                {isCurrent ? <Badge tone="accent" size="xs" className="ml-2 align-middle">Ahora</Badge> : null}
              </p>
              <p className="text-sm text-muted">
                Turno {periodLabel(shift.period).toLowerCase()}, de {shortTime(new Date(shift.start), timeZone)} a{' '}
                {shortTime(new Date(shift.end), timeZone)}
              </p>
            </li>
          )
        })}
      </ol>
      {townCalendar}
    </>
  )
}
