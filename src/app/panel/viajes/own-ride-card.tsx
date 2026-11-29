import Link from 'next/link'
import type { OwnSharedRide } from '@/lib/data/panel'
import { capitalize, formatPrice, longDate, shortTime } from '@/lib/domain/format'
import { seatsText } from '@/lib/domain/shared-rides'
import { RideControls } from './ride-controls'

/** A ride of the driver. Upcoming published rides can change seats or be cancelled; any ride can be duplicated. */
export function OwnRideCard({
  ride,
  timeZone,
  editable,
}: {
  ride: OwnSharedRide
  timeZone: string
  /** false for past rides and for a suspended driver. */
  editable: boolean
}) {
  const departs = new Date(ride.departsAt)
  const when = `${longDate(departs, timeZone)} a las ${shortTime(departs, timeZone)}`
  const cancelled = ride.status === 'cancelled'
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <h3 className="font-semibold">
        {ride.origin}
        <span aria-hidden="true"> → </span>
        <span className="sr-only"> a </span>
        {ride.destination}
      </h3>
      <p className="text-sm">
        {capitalize(when)} · {formatPrice(ride.pricePerPerson)} por persona
      </p>
      {ride.meetingPoint ? <p className="text-sm opacity-80">Sale de {ride.meetingPoint}</p> : null}
      {cancelled ? <p className="text-sm font-semibold">Cancelado</p> : null}
      {editable && !cancelled ? (
        <RideControls
          rideId={ride.id}
          availableSeats={ride.availableSeats}
          totalSeats={ride.totalSeats}
          summary={`a ${ride.destination} del ${when}`}
        />
      ) : !cancelled ? (
        <p className="text-sm">{seatsText(ride.availableSeats)}</p>
      ) : null}
      <Link href={`/panel/viajes?duplicar=${ride.id}#publicar`} className="inline-flex min-h-11 items-center text-sm underline">
        Duplicar<span className="sr-only"> el viaje a {ride.destination} del {when}</span>
      </Link>
    </article>
  )
}
