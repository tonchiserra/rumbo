import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Skeleton } from '@/components/skeleton'
import { requireDriver } from '@/lib/auth/driver'
import { listOwnSharedRides, type OwnSharedRide } from '@/lib/data/panel'
import { priceInputText, shortTime } from '@/lib/domain/format'
import { publishDateLabel, publishDates } from '@/lib/domain/shared-rides'
import { localParts, toIsoDate } from '@/lib/domain/time-zone'
import { serverNow } from '@/lib/time'
import { OwnRideCard } from './own-ride-card'
import { PublishForm, type RideDefaults } from './publish-form'

export const metadata: Metadata = { title: 'Viajes' }

/** Past rides stay listed for a while, to duplicate them. */
const RECENT_DAYS = 14
const DAY_MS = 86_400_000

type Props = PageProps<'/panel/viajes'>

export default function PanelRidesPage({ searchParams }: Props) {
  return (
    <div className="flex flex-col gap-6 py-4">
      <h1 className="text-2xl font-semibold">Mis viajes compartidos</h1>
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <Rides searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

/** A new ride starts from the town and the vehicle's seats; "Duplicar" copies everything but the dates. */
function defaultsFrom(ride: OwnSharedRide | undefined, origin: string, seats: number | null, timeZone: string): RideDefaults {
  if (!ride) {
    return { origin, destination: '', time: '', totalSeats: seats ? String(seats) : '4', price: '', meetingPoint: '', notes: '' }
  }
  return {
    origin: ride.origin,
    destination: ride.destination,
    time: shortTime(new Date(ride.departsAt), timeZone),
    totalSeats: String(ride.totalSeats),
    price: priceInputText(ride.pricePerPerson),
    meetingPoint: ride.meetingPoint ?? '',
    notes: ride.notes ?? '',
  }
}

async function Rides({ searchParams }: Pick<Props, 'searchParams'>) {
  const [{ driver }, search, now] = await Promise.all([requireDriver('/panel/viajes'), searchParams, serverNow()])
  const { timeZone } = driver.town.config
  const today = toIsoDate(localParts(now, timeZone))
  const rides = await listOwnSharedRides(driver.id, new Date(now.getTime() - RECENT_DAYS * DAY_MS).toISOString())
  const upcoming = rides.filter((ride) => Date.parse(ride.departsAt) > now.getTime())
  const past = rides.filter((ride) => Date.parse(ride.departsAt) <= now.getTime()).reverse()
  // Only one of the listed rides of this driver can be duplicated: the id in the URL is not trusted.
  const source = typeof search.duplicar === 'string' ? rides.find((ride) => ride.id === search.duplicar) : undefined
  const editable = driver.status !== 'suspended'

  return (
    <>
      <section id="publicar" aria-labelledby="publish-title" className="flex scroll-mt-4 flex-col gap-4">
        <h2 id="publish-title" className="text-lg font-semibold">
          {source ? 'Duplicar un viaje' : 'Publicar un viaje'}
        </h2>
        {editable ? (
          <PublishForm
            key={source?.id ?? 'new'}
            dates={publishDates(today).map((date) => ({ value: date, label: publishDateLabel(date, today, timeZone) }))}
            defaults={defaultsFrom(source, driver.town.name, driver.vehicle.seats, timeZone)}
          />
        ) : (
          <p>Con la cuenta suspendida no podés publicar viajes.</p>
        )}
      </section>

      <section aria-labelledby="upcoming-title" className="flex flex-col gap-3">
        <h2 id="upcoming-title" className="text-lg font-semibold">
          Próximos
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState title="No tenés viajes por salir" />
        ) : (
          <ul className="flex flex-col gap-3">
            {upcoming.map((ride) => (
              <li key={ride.id}>
                <OwnRideCard ride={ride} timeZone={timeZone} editable={editable} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 ? (
        <section aria-labelledby="past-title" className="flex flex-col gap-3">
          <h2 id="past-title" className="text-lg font-semibold">
            Anteriores
          </h2>
          <ul className="flex flex-col gap-3">
            {past.map((ride) => (
              <li key={ride.id}>
                <OwnRideCard ride={ride} timeZone={timeZone} editable={false} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}
