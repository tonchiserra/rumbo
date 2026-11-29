import Link from 'next/link'
import { EmptyState } from '@/components/empty-state'
import { SharedRideCard } from '@/components/shared-ride-card'
import { listSharedRides } from '@/lib/data/shared-rides'
import type { Town } from '@/lib/data/types'
import { upcomingRides } from '@/lib/domain/shared-rides'
import { serverNow } from '@/lib/time'

const COUNT = 3

/** Goes inside <Suspense>: filters with the request time. */
export async function UpcomingRides({ town }: { town: Town }) {
  const [rides, now] = await Promise.all([listSharedRides(town.id), serverNow()])
  const upcoming = upcomingRides(rides, now).slice(0, COUNT)
  return (
    <section aria-labelledby="rides-title" className="flex flex-col gap-3">
      <h2 id="rides-title" className="text-lg font-semibold">
        Próximos viajes compartidos
      </h2>
      {upcoming.length === 0 ? (
        <EmptyState title="No hay viajes compartidos publicados" />
      ) : (
        <ul className="flex flex-col gap-3">
          {upcoming.map((ride) => (
            <li key={ride.id}>
              <SharedRideCard ride={ride} town={town.slug} timeZone={town.config.timeZone} showDate />
            </li>
          ))}
        </ul>
      )}
      <Link href={`/${town.slug}/viajes`} className="text-sm underline">
        Ver todos los viajes
      </Link>
    </section>
  )
}
