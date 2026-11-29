import Link from 'next/link'
import { BookingPicker } from '@/components/booking-picker'
import { NAV_FORWARD } from '@/components/page-transition'
import type { PublicSharedRide } from '@/lib/data/types'
import { capitalize, formatPrice, longDate, shortTime } from '@/lib/domain/format'
import { seatsText } from '@/lib/domain/shared-rides'

export function SharedRideCard({
  ride,
  town,
  timeZone,
  showDate = false,
}: {
  ride: PublicSharedRide
  town: string
  timeZone: string
  /** The home page has no per-day heading: the date goes in the card. */
  showDate?: boolean
}) {
  const departs = new Date(ride.departsAt)
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {ride.origin}
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> a </span>
          {ride.destination}
        </h3>
        <p className="shrink-0 text-lg font-semibold">{shortTime(departs, timeZone)}</p>
      </div>
      {showDate ? <p className="text-sm">{capitalize(longDate(departs, timeZone))}</p> : null}
      <p className="text-sm">
        {formatPrice(ride.pricePerPerson)} por persona · {seatsText(ride.availableSeats)}
      </p>
      {ride.meetingPoint ? <p className="text-sm opacity-80">Sale de {ride.meetingPoint}</p> : null}
      {ride.notes ? <p className="text-sm opacity-80">{ride.notes}</p> : null}
      <p className="text-sm">
        Conductor:{' '}
        <Link href={`/${town}/conductores/${ride.driver.slug}`} transitionTypes={NAV_FORWARD} className="underline">
          {ride.driver.name}
        </Link>
      </p>
      <BookingPicker
        driverName={ride.driver.name}
        phone={ride.driver.phone}
        whatsapp={ride.driver.whatsapp}
        destination={ride.destination}
        departsAt={ride.departsAt}
        availableSeats={ride.availableSeats}
        timeZone={timeZone}
      />
    </article>
  )
}
