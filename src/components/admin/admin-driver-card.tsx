import Link from 'next/link'
import type { AdminDriver } from '@/lib/admin/mappers'
import type { Town } from '@/lib/data/types'
import { whatsAppNumber } from '@/lib/domain/contact'
import { driverBadges } from '@/lib/domain/driver-admin'
import { longDate } from '@/lib/domain/format'
import { formatPhone } from '@/lib/domain/phone'
import { DriverActions } from './driver-actions'
import { BADGE_CLASS } from './styles'

/** A driver in /admin/conductores: who they are, their state and what can be done. */
export function AdminDriverCard({ driver, town }: { driver: AdminDriver; town: Town }) {
  const titleId = `driver-${driver.id}`
  return (
    <article aria-labelledby={titleId} className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="font-semibold">
          {driver.name}
        </h3>
        <p className="text-sm">
          {formatPhone(driver.phone)}
          {driver.vehicle ? ` · ${driver.vehicle}` : ''}
        </p>
        {driver.status === 'pending' ? (
          <p className="text-sm opacity-80">Se registró el {longDate(new Date(driver.createdAt), town.config.timeZone)}</p>
        ) : null}
        <ul aria-label="Estado" className="mt-1 flex flex-wrap gap-1.5">
          {driverBadges(driver).map((badge) => (
            <li key={badge.label} data-tone={badge.tone} className={BADGE_CLASS}>
              {badge.label}
            </li>
          ))}
        </ul>
        {driver.status === 'active' && driver.visible ? (
          <Link href={`/${town.slug}/conductores/${driver.slug}`} className="flex min-h-11 items-center text-sm underline">
            Ver perfil público<span className="sr-only"> de {driver.name}</span>
          </Link>
        ) : null}
      </div>
      <DriverActions
        driver={{
          id: driver.id,
          name: driver.name,
          status: driver.status,
          visible: driver.visible,
          consentedAt: driver.consentedAt,
          hasAccount: driver.hasAccount,
          invitationExpiresAt: driver.invitationExpiresAt,
        }}
        whatsappNumber={whatsAppNumber(driver)}
        townName={town.name}
        timeZone={town.config.timeZone}
      />
    </article>
  )
}
