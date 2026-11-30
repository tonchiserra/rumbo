import type { Metadata } from 'next'
import { Suspense, ViewTransition } from 'react'
import { CarpoolCard } from '@/components/carpool-card'
import { NAV_FORWARD, PageTransition } from '@/components/page-transition'
import { SharedRideCard } from '@/components/shared-ride-card'
import { ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { listCarpools } from '@/lib/data/carpools'
import { getRatingSummaries } from '@/lib/data/ratings'
import { listSharedRides } from '@/lib/data/shared-rides'
import { getTownOrNotFound } from '@/lib/data/towns'
import type { PublicCarpool, PublicSharedRide } from '@/lib/data/types'
import { capitalize, longDate, relativeDayLabel } from '@/lib/domain/format'
import { groupByDay, upcomingRides } from '@/lib/domain/shared-rides'
import { instantFromLocal, localParts, toIsoDate } from '@/lib/domain/time-zone'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Viajes compartidos' }

type Props = PageProps<'/[town]/viajes'>

export default function SharedRidesPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-5">
        <h1 className="sr-only">Viajes compartidos</h1>
        <Suspense
          fallback={
            <ViewTransition exit="disappear">
              <div className="flex flex-col gap-3">
                <Skeleton className="h-7 w-48 rounded-2xl" />
                <Skeleton className="h-80" />
              </div>
            </ViewTransition>
          }
        >
          <ViewTransition enter="appear" default="none">
            <SharedRides params={params} />
          </ViewTransition>
        </Suspense>
      </div>
    </PageTransition>
  )
}

type Trip = { kind: 'taxi'; departsAt: string; ride: PublicSharedRide } | { kind: 'car'; departsAt: string; trip: PublicCarpool }

/**
 * Upcoming trips by day ("Hoy", "Mañana", then the date): the taxi drivers' shared rides (with the
 * driver's stars) and private cars sharing costs, side by side. On top, the way to publish your own.
 */
async function SharedRides({ params }: Pick<Props, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  // The caches may hold trips that already left: they are filtered with the request time.
  const [rides, carpools, ratings, now] = await Promise.all([
    listSharedRides(town.id),
    listCarpools(town.id),
    getRatingSummaries(town.id),
    serverNow(),
  ])
  const upcoming = upcomingRides<Trip>(
    [
      ...rides.map((ride) => ({ kind: 'taxi' as const, departsAt: ride.departsAt, ride })),
      ...carpools.map((trip) => ({ kind: 'car' as const, departsAt: trip.departsAt, trip })),
    ],
    now,
  )
  const timeZone = town.config.timeZone
  const today = toIsoDate(localParts(now, timeZone))
  const publish = `/${town.slug}/viajes/publicar`

  if (upcoming.length === 0) {
    return (
      <EmptyState
        icon="car"
        title="No hay viajes publicados"
        action={
          <ButtonLink href={publish} transitionTypes={NAV_FORWARD} icon="plus">
            Publicar un viaje
          </ButtonLink>
        }
      >
        Cuando un remisero o alguien que viaja en su auto publique uno, va a aparecer acá.
      </EmptyState>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <Card padding="sm" elevation="row" className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm">
          <span className="block font-semibold">¿Viajás en tu auto?</span>
          <span className="text-muted">Publicá el viaje y compartí los gastos.</span>
        </p>
        <ButtonLink href={publish} transitionTypes={NAV_FORWARD} variant="soft" size="sm" icon="plus">
          Publicar
        </ButtonLink>
      </Card>
      {groupByDay(upcoming, timeZone).map(({ date, rides: ofTheDay }) => {
        const relative = relativeDayLabel(date, today)
        const full = longDate(instantFromLocal(date, 12 * 60, timeZone), timeZone)
        return (
          <section key={date} aria-labelledby={`day-${date}`} className="flex flex-col gap-3">
            <h2 id={`day-${date}`} className="flex flex-wrap items-baseline gap-x-2 text-xl font-semibold">
              {relative ? (
                <>
                  {relative}
                  <span className="font-sans text-sm font-normal text-muted">{full}</span>
                </>
              ) : (
                capitalize(full)
              )}
            </h2>
            <ul className="grid gap-3 @2xl:grid-cols-2">
              {ofTheDay.map((item) =>
                item.kind === 'taxi' ? (
                  <li key={item.ride.id}>
                    <SharedRideCard ride={item.ride} town={town.slug} timeZone={timeZone} rating={ratings[item.ride.driver.id]} />
                  </li>
                ) : (
                  <li key={item.trip.id}>
                    <CarpoolCard trip={item.trip} timeZone={timeZone} />
                  </li>
                ),
              )}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
