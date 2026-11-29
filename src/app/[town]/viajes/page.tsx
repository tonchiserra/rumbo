import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { PageTransition } from '@/components/page-transition'
import { SharedRideCard } from '@/components/shared-ride-card'
import { Skeleton } from '@/components/skeleton'
import { listSharedRides } from '@/lib/data/shared-rides'
import { getTownOrNotFound } from '@/lib/data/towns'
import { capitalize, longDate } from '@/lib/domain/format'
import { groupByDay, upcomingRides } from '@/lib/domain/shared-rides'
import { instantFromLocal } from '@/lib/domain/time-zone'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Viajes compartidos' }

type Props = PageProps<'/[town]/viajes'>

export default function SharedRidesPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Viajes compartidos</h1>
        <p className="text-sm opacity-80">Viajes con lugares para compartir. Reservás por WhatsApp con el conductor.</p>
        <Suspense fallback={<Skeleton className="h-72" />}>
          <SharedRides params={params} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

async function SharedRides({ params }: Pick<Props, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  // The cache may hold rides that already left: they are filtered with the request time.
  const [rides, now] = await Promise.all([listSharedRides(town.id), serverNow()])
  const upcoming = upcomingRides(rides, now)
  const timeZone = town.config.timeZone

  if (upcoming.length === 0) {
    return (
      <EmptyState title="No hay viajes compartidos publicados">Cuando un conductor publique uno, va a aparecer acá.</EmptyState>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {groupByDay(upcoming, timeZone).map(({ date, rides: ofTheDay }) => (
        <section key={date} aria-labelledby={`day-${date}`} className="flex flex-col gap-3">
          <h2 id={`day-${date}`} className="text-lg font-semibold">
            {capitalize(longDate(instantFromLocal(date, 12 * 60, timeZone), timeZone))}
          </h2>
          <ul className="flex flex-col gap-3">
            {ofTheDay.map((ride) => (
              <li key={ride.id}>
                <SharedRideCard ride={ride} town={town.slug} timeZone={timeZone} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
