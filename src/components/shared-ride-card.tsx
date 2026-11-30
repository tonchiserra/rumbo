import Link from 'next/link'
import { useId } from 'react'
import { BookingPicker } from '@/components/booking-picker'
import { DriverAvatar } from '@/components/driver-avatar'
import { Icon, type IconName } from '@/components/icon'
import { NAV_FORWARD } from '@/components/page-transition'
import { Card } from '@/components/ui/card'
import { Price } from '@/components/ui/price'
import { StarRating } from '@/components/ui/star-rating'
import type { PublicSharedRide, RatingSummary } from '@/lib/data/types'
import { capitalize, longDate, shortTime } from '@/lib/domain/format'
import { seatsText } from '@/lib/domain/shared-rides'

/**
 * A shared ride: departure time and route on the left, price per person on the right; then the
 * seats left and where it leaves from; then who drives (photo, name, stars: a tap opens the
 * profile); and booking over WhatsApp.
 */
export function SharedRideCard({
  ride,
  town,
  timeZone,
  rating,
  showDate = false,
}: {
  ride: PublicSharedRide
  town: string
  timeZone: string
  /** The driver's stars, when they have ratings. */
  rating?: RatingSummary
  /** The home page has no per-day heading: the date goes in the card. */
  showDate?: boolean
}) {
  const titleId = useId()
  const departs = new Date(ride.departsAt)
  return (
    <Card as="article" aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {showDate ? <p className="text-sm font-semibold text-accent-ink">{capitalize(longDate(departs, timeZone))}</p> : null}
          <p className="font-display text-3xl leading-none font-bold tabular-nums">
            <time dateTime={ride.departsAt}>{shortTime(departs, timeZone)}</time>
          </p>
          <h3 id={titleId} className="font-semibold">
            {ride.origin}
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> a </span>
            {ride.destination}
          </h3>
        </div>
        <p className="flex shrink-0 flex-col items-end">
          <Price pesos={ride.pricePerPerson} size="lg" />
          <span className="text-sm text-muted">por persona</span>
        </p>
      </div>

      <ul className="flex flex-col gap-1.5 text-sm text-muted">
        <Detail icon="users">{seatsText(ride.availableSeats)}</Detail>
        {ride.meetingPoint ? <Detail icon="mapPin">Sale de {ride.meetingPoint}</Detail> : null}
        {ride.notes ? <Detail icon="circleInfo">{ride.notes}</Detail> : null}
      </ul>

      <Link
        href={`/${town}/conductores/${ride.driver.slug}`}
        transitionTypes={NAV_FORWARD}
        className="group flex items-center gap-3 rounded-2xl bg-background px-3 py-2.5 transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-[0.99]"
      >
        <DriverAvatar name={ride.driver.name} photoPath={ride.driver.photoPath} size="compact" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-xs text-muted">Conductor</span>
          <span className="truncate font-semibold">{ride.driver.name}</span>
          {rating ? <StarRating average={rating.average} count={rating.count} /> : null}
        </span>
        <Icon
          name="chevronRight"
          className="size-5 shrink-0 text-muted transition-[translate] duration-200 ease-snappy motion-safe:group-hover:translate-x-0.5"
        />
      </Link>

      <BookingPicker
        driverName={ride.driver.name}
        phone={ride.driver.phone}
        whatsapp={ride.driver.whatsapp}
        destination={ride.destination}
        departsAt={ride.departsAt}
        availableSeats={ride.availableSeats}
        timeZone={timeZone}
      />
    </Card>
  )
}

function Detail({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <Icon name={icon} className="mt-px size-4.5 shrink-0" />
      <span>{children}</span>
    </li>
  )
}
