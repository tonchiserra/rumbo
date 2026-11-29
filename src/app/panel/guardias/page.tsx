import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Skeleton } from '@/components/skeleton'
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
      <h1 id="duty-shifts-title" className="text-2xl font-semibold">
        Mis guardias
      </h1>
      <p className="text-sm opacity-80">Las carga la administración. Si ves un error, avisale.</p>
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
    <Link href={`/${town.slug}/guardias`} className="inline-flex min-h-11 items-center text-sm underline">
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
      <ol aria-labelledby="duty-shifts-title" className="flex flex-col gap-2">
        {mine.map((shift) => {
          const isCurrent = shift.date === current.date && shift.period === current.period
          return (
            <li
              key={`${shift.date}-${shift.period}`}
              aria-current={isCurrent ? 'true' : undefined}
              className="rounded-xl border border-black/10 px-4 py-3 aria-[current=true]:border-accent aria-[current=true]:bg-accent/10"
            >
              <p className="font-medium">
                {capitalize(longDate(new Date(shift.start), timeZone))}
                {isCurrent ? <span className="ml-2 rounded bg-accent px-1.5 text-sm text-white">Ahora</span> : null}
              </p>
              <p className="text-sm opacity-80">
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
