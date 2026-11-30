import { useId } from 'react'
import { BookingPicker } from '@/components/booking-picker'
import { Icon, type IconName } from '@/components/icon'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Price } from '@/components/ui/price'
import type { PublicCarpool } from '@/lib/data/types'
import { capitalize, longDate, shortTime } from '@/lib/domain/format'
import { seatsText } from '@/lib/domain/shared-rides'

/**
 * A private car trip to share costs: the same layout as SharedRideCard (time and route, the
 * contribution per person, seats and meeting point, who drives, join over WhatsApp), marked
 * "Auto particular". The contact has no profile in Rumbo: their name, no link.
 */
export function CarpoolCard({ trip, timeZone, showDate = false }: { trip: PublicCarpool; timeZone: string; showDate?: boolean }) {
  const titleId = useId()
  const departs = new Date(trip.departsAt)
  return (
    <Card as="article" aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <Badge tone="info" size="xs">
            Auto particular
          </Badge>
          {showDate ? <p className="text-sm font-semibold text-accent-ink">{capitalize(longDate(departs, timeZone))}</p> : null}
          <p className="font-display text-3xl leading-none font-bold tabular-nums">
            <time dateTime={trip.departsAt}>{shortTime(departs, timeZone)}</time>
          </p>
          <h3 id={titleId} className="font-semibold">
            {trip.origin}
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> a </span>
            {trip.destination}
          </h3>
        </div>
        <p className="flex shrink-0 flex-col items-end">
          {trip.contribution === null ? (
            <span className="font-display text-lg font-bold">A convenir</span>
          ) : (
            <Price pesos={trip.contribution} size="lg" />
          )}
          <span className="text-sm text-muted">aporte por persona</span>
        </p>
      </div>

      <ul className="flex flex-col gap-1.5 text-sm text-muted">
        <Detail icon="users">{seatsText(trip.availableSeats)}</Detail>
        {trip.meetingPoint ? <Detail icon="mapPin">Sale de {trip.meetingPoint}</Detail> : null}
        {trip.notes ? <Detail icon="circleInfo">{trip.notes}</Detail> : null}
      </ul>

      <div className="flex items-center gap-3 rounded-2xl bg-background px-3 py-2.5">
        <Avatar name={trip.contactName} size="sm" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs text-muted">Maneja</span>
          <span className="truncate font-semibold">{trip.contactName}</span>
        </span>
      </div>

      <BookingPicker
        driverName={trip.contactName}
        phone={trip.contactPhone}
        whatsapp={null}
        destination={trip.destination}
        departsAt={trip.departsAt}
        availableSeats={trip.availableSeats}
        timeZone={timeZone}
        purpose="join"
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
