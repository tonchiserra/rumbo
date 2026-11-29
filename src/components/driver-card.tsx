import Link from 'next/link'
import { DriverAvatar } from '@/components/driver-avatar'
import { NAV_FORWARD } from '@/components/page-transition'
import type { PublicDriver } from '@/lib/data/types'
import { vehicleText } from '@/lib/domain/format'

/** Directory card. The photo is a shared element with the profile (transitionId). */
export function DriverCard({ town, driver }: { town: string; driver: PublicDriver }) {
  const vehicle = vehicleText(driver.vehicle)
  return (
    <Link
      href={`/${town}/conductores/${driver.slug}`}
      prefetch={true}
      transitionTypes={NAV_FORWARD}
      className="flex items-center gap-3 rounded-2xl border border-black/10 p-4"
    >
      <DriverAvatar name={driver.name} photoPath={driver.photoPath} transitionId={driver.id} />
      <div className="min-w-0">
        <p className="font-semibold">{driver.name}</p>
        {vehicle ? <p className="text-sm opacity-80">{vehicle}</p> : null}
        {driver.services.length > 0 ? (
          <p className="mt-1 text-sm opacity-80">{driver.services.map((s) => s.name).join(' · ')}</p>
        ) : null}
      </div>
    </Link>
  )
}
