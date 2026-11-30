import { DriverAvatar } from '@/components/driver-avatar'
import { Icon } from '@/components/icon'
import { NAV_FORWARD } from '@/components/page-transition'
import { CardLink } from '@/components/ui/card'
import { StarRating } from '@/components/ui/star-rating'
import type { PublicDriver, RatingSummary } from '@/lib/data/types'
import { vehicleText } from '@/lib/domain/format'

/**
 * Directory card: lifts on hover. The photo is a shared element with the profile (transitionId).
 * The stars show only when the driver has ratings.
 */
export function DriverCard({ town, driver, rating }: { town: string; driver: PublicDriver; rating?: RatingSummary }) {
  const vehicle = vehicleText(driver.vehicle)
  return (
    <CardLink
      href={`/${town}/conductores/${driver.slug}`}
      prefetch={true}
      transitionTypes={NAV_FORWARD}
      padding="sm"
      className="group flex items-center gap-4"
    >
      <DriverAvatar name={driver.name} photoPath={driver.photoPath} transitionId={driver.id} />
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-semibold">{driver.name}</p>
        {rating ? <StarRating average={rating.average} count={rating.count} className="mt-0.5 mb-1" /> : null}
        {vehicle ? <p className="text-sm text-muted">{vehicle}</p> : null}
        {driver.services.length > 0 ? (
          <p className="mt-1 text-sm text-muted">{driver.services.map((s) => s.name).join(' · ')}</p>
        ) : null}
      </div>
      <Icon
        name="chevronRight"
        className="size-6 shrink-0 text-muted transition-[translate] duration-200 ease-snappy motion-safe:group-hover:translate-x-0.5"
      />
    </CardLink>
  )
}
