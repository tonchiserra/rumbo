import Link from 'next/link'
import { NAV_LATERAL } from '@/components/page-transition'
import { EmptyState } from '@/components/ui/empty-state'
import { SharedRideCard } from '@/components/shared-ride-card'
import { getRatingSummaries } from '@/lib/data/ratings'
import { listSharedRides } from '@/lib/data/shared-rides'
import type { Town } from '@/lib/data/types'
import { upcomingRides } from '@/lib/domain/shared-rides'
import { serverNow } from '@/lib/time'

const COUNT = 3

/** Goes inside <Suspense>: filters with the request time. */
export async function UpcomingRides({ town }: { town: Town }) {
  const [rides, ratings, now] = await Promise.all([listSharedRides(town.id), getRatingSummaries(town.id), serverNow()])
  const upcoming = upcomingRides(rides, now).slice(0, COUNT)
  return (
    <section aria-labelledby="rides-title" className="@container flex flex-col gap-3">
      <h2 id="rides-title" className="text-xl font-semibold">
        Próximos viajes compartidos
      </h2>
      {upcoming.length === 0 ? (
        <EmptyState title="No hay viajes compartidos publicados" />
      ) : (
        <ul className="grid gap-3 @2xl:grid-cols-2">
          {upcoming.map((ride) => (
            <li key={ride.id}>
              <SharedRideCard
                ride={ride}
                town={town.slug}
                timeZone={town.config.timeZone}
                rating={ratings[ride.driver.id]}
                showDate
              />
            </li>
          ))}
        </ul>
      )}
      <Link href={`/${town.slug}/viajes`} transitionTypes={NAV_LATERAL} className="self-start text-sm underline font-semibold text-accent-ink">
        Ver todos los viajes
      </Link>
    </section>
  )
}
