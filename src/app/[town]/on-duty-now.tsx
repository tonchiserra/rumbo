import Link from 'next/link'
import { ContactButtons } from '@/components/contact-buttons'
import { DriverAvatar } from '@/components/driver-avatar'
import { EmptyState } from '@/components/empty-state'
import { NAV_FORWARD } from '@/components/page-transition'
import { APP_NAME } from '@/lib/config/app'
import { getDutyShifts } from '@/lib/data/duty-shifts'
import type { Town } from '@/lib/data/types'
import { contactMessage } from '@/lib/domain/contact'
import { findShift, periodLabel } from '@/lib/domain/duty-shifts'
import { shortTime } from '@/lib/domain/format'
import { formatPhone } from '@/lib/domain/phone'
import { currentShift, nextShift, shiftRange } from '@/lib/domain/shifts'
import { serverNow } from '@/lib/time'

/**
 * Duty shift in effect (spec 8.1), computed on every request with the town's local time
 * over cached shifts: it changes right at the shift change. It goes inside <Suspense>.
 */
export async function OnDutyNow({ town }: { town: Town }) {
  const now = await serverNow()
  const shift = currentShift(now, town.config)
  const next = nextShift(shift)
  const shifts = await getDutyShifts({ id: town.id, slug: town.slug }, shift.date, next.date)
  const current = findShift(shifts, shift)
  const upcoming = findShift(shifts, next)

  const timeZone = town.config.timeZone
  const { start, end } = shiftRange(shift, town.config)
  const period = `Turno ${periodLabel(shift.period).toLowerCase()}, de ${shortTime(start, timeZone)} a ${shortTime(end, timeZone)}`

  if (!current) {
    return (
      <EmptyState title="No hay guardia cargada para este turno">
        <p>{period}. Mirá quién está disponible ahora.</p>
      </EmptyState>
    )
  }

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <p className="text-sm opacity-80">{period}</p>
      <div className="flex items-center gap-3">
        <DriverAvatar name={current.name} photoPath={current.photoPath} />
        <div className="min-w-0">
          <p className="text-lg font-semibold">
            {current.slug ? (
              <Link href={`/${town.slug}/conductores/${current.slug}`} transitionTypes={NAV_FORWARD}>
                {current.name}
              </Link>
            ) : (
              current.name
            )}
          </p>
          <p className="text-sm">{formatPhone(current.phone)}</p>
        </div>
      </div>
      <ContactButtons
        name={current.name}
        phone={current.phone}
        whatsapp={current.whatsapp}
        message={contactMessage({ driverName: current.name, appName: APP_NAME })}
      />
      {upcoming ? (
        <p className="text-sm opacity-80">
          Después: {upcoming.name} (turno {periodLabel(next.period).toLowerCase()})
        </p>
      ) : null}
    </article>
  )
}
