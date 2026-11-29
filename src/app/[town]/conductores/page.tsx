import type { Metadata } from 'next'
import { Suspense } from 'react'
import { DriverCard } from '@/components/driver-card'
import { EmptyState } from '@/components/empty-state'
import { PageTransition } from '@/components/page-transition'
import { ServiceFilter } from '@/components/service-filter'
import { Skeleton } from '@/components/skeleton'
import { listDrivers } from '@/lib/data/drivers'
import { listServices } from '@/lib/data/services'
import { getTownOrNotFound } from '@/lib/data/towns'
import { filterByService, serviceFromSearch, servicesWithDrivers } from '@/lib/domain/directory'

export const metadata: Metadata = { title: 'Conductores' }

type Props = PageProps<'/[town]/conductores'>

export default function DriversPage({ params, searchParams }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Conductores</h1>
        <Suspense fallback={<Skeleton className="h-72" />}>
          <Directory params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

async function Directory({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ town: slug }, search] = await Promise.all([params, searchParams])
  const town = await getTownOrNotFound(slug)
  const [drivers, services] = await Promise.all([listDrivers(town.id), listServices()])
  const offered = servicesWithDrivers(services, drivers)
  const service = serviceFromSearch(search.servicio, offered)
  const list = filterByService(drivers, service)

  return (
    <>
      {offered.length > 0 ? <ServiceFilter town={town.slug} services={offered} active={service} /> : null}
      {list.length === 0 ? (
        <EmptyState title="Todavía no hay conductores en el directorio" />
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((driver) => (
            <li key={driver.id}>
              <DriverCard town={town.slug} driver={driver} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
