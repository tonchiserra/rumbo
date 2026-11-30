import Link from 'next/link'
import { ContactButtons } from '@/components/contact-buttons'
import { DriverAvatar } from '@/components/driver-avatar'
import { NAV_FORWARD } from '@/components/page-transition'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { ListRow, ListRowLink } from '@/components/ui/list-row'
import { APP_NAME } from '@/lib/config/app'
import { getDutyShifts } from '@/lib/data/duty-shifts'
import type { PublicDutyShift, Town } from '@/lib/data/types'
import { contactMessage } from '@/lib/domain/contact'
import { findShift, periodLabel } from '@/lib/domain/duty-shifts'
import { shortTime } from '@/lib/domain/format'
import { formatPhone } from '@/lib/domain/phone'
import { currentShift, nextShift, shiftRange } from '@/lib/domain/shifts'
import { serverNow } from '@/lib/time'

/**
 * Duty shift in effect (spec 8.1), computed on every request with the town's local time
 * over cached shifts: it changes right at the shift change. It goes inside <Suspense>.
 * First who is on duty now, with call and WhatsApp; below, smaller, who comes next.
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
  const nextStart = shortTime(shiftRange(next, town.config).start, timeZone)

  return (
    <div className="flex flex-col gap-3">
      {current ? (
        <Card as="article" className="flex flex-col gap-4">
          <Badge tone="positive" live>
            {period}
          </Badge>
          <div className="flex items-center gap-4">
            <DriverAvatar name={current.name} photoPath={current.photoPath} />
            <div className="min-w-0">
              <p className="font-display text-xl font-semibold">
                {current.slug ? (
                  <Link href={`/${town.slug}/conductores/${current.slug}`} transitionTypes={NAV_FORWARD}>
                    {current.name}
                  </Link>
                ) : (
                  current.name
                )}
              </p>
              <p className="text-sm text-muted">{formatPhone(current.phone)}</p>
            </div>
          </div>
          <ContactButtons
            name={current.name}
            phone={current.phone}
            whatsapp={current.whatsapp}
            message={contactMessage({ driverName: current.name, appName: APP_NAME })}
          />
        </Card>
      ) : (
        <EmptyState title="No hay guardia cargada para este turno">
          <p>{period}. Mirá quién está disponible ahora.</p>
        </EmptyState>
      )}
      {upcoming ? (
        <NextOnDuty
          driver={upcoming}
          town={town.slug}
          period={`Sigue · turno ${periodLabel(next.period).toLowerCase()}`}
          start={nextStart}
        />
      ) : null}
    </div>
  )
}

/**
 * Who takes over at the next shift change: a quiet row with the start time on the right; the
 * profile (with call and WhatsApp) is one tap away when it is visible.
 */
function NextOnDuty({ driver, town, period, start }: { driver: PublicDutyShift; town: string; period: string; start: string }) {
  const slots = {
    leading: <DriverAvatar name={driver.name} photoPath={driver.photoPath} size="compact" />,
    title: driver.name,
    description: period,
    trailing: (
      <span className="font-display text-lg font-bold">
        <span className="sr-only">desde las </span>
        {start}
      </span>
    ),
  }
  return driver.slug ? (
    <ListRowLink href={`/${town}/conductores/${driver.slug}`} transitionTypes={NAV_FORWARD} {...slots} />
  ) : (
    <ListRow {...slots} />
  )
}
