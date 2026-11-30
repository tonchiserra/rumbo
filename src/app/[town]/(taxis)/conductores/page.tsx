import type { Metadata } from 'next'
import { Suspense, ViewTransition } from 'react'
import { DriverCard } from '@/components/driver-card'
import { DriverFilters } from '@/components/driver-filters'
import { PageTransition } from '@/components/page-transition'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { listDrivers } from '@/lib/data/drivers'
import { getRatingSummaries } from '@/lib/data/ratings'
import { listServices } from '@/lib/data/services'
import { getTownOrNotFound } from '@/lib/data/towns'
import { filterByService, serviceFromSearch, servicesWithDrivers } from '@/lib/domain/directory'

export const metadata: Metadata = { title: 'Conductores' }

type Props = PageProps<'/[town]/conductores'>

export default function DriversPage({ params, searchParams }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-5">
        <h1 className="sr-only">Conductores</h1>
        <Suspense
          fallback={
            <div className="flex flex-col gap-4">
              <Skeleton className="h-11 w-32 rounded-full" />
              <Skeleton className="h-72" />
            </div>
          }
        >
          <Directory params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

/**
 * The filters panel on top and the cards below, each with its stars when the driver has ratings.
 * Each card has its own view transition, so applying or removing a filter fades the leaving cards
 * out, fades the new ones in and slides the rest into place.
 */
async function Directory({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ town: slug }, search] = await Promise.all([params, searchParams])
  const town = await getTownOrNotFound(slug)
  const [drivers, services, ratings] = await Promise.all([
    listDrivers(town.id),
    listServices(),
    getRatingSummaries(town.id),
  ])
  const offered = servicesWithDrivers(services, drivers)
  const service = serviceFromSearch(search.servicio, offered)
  const list = filterByService(drivers, service)

  return (
    <>
      {offered.length > 0 ? (
        <DriverFilters
          base={`/${town.slug}/conductores`}
          services={offered.map(({ slug, name }) => ({ slug, name, count: filterByService(drivers, slug).length }))}
          active={service}
          total={drivers.length}
        />
      ) : null}
      {list.length === 0 ? (
        <EmptyState title="Todavía no hay conductores en el directorio" />
      ) : (
        <ul className="grid gap-3 @2xl:grid-cols-2">
          {list.map((driver) => (
            <ViewTransition key={driver.id} enter="appear" exit="disappear">
              <li>
                <DriverCard town={town.slug} driver={driver} rating={ratings[driver.id]} />
              </li>
            </ViewTransition>
          ))}
        </ul>
      )}
    </>
  )
}
