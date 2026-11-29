import { Suspense, ViewTransition } from 'react'
import { PageTransition } from '@/components/page-transition'
import { Skeleton } from '@/components/skeleton'
import { getTownOrNotFound } from '@/lib/data/towns'
import { AvailableDrivers } from './available-drivers'
import { OnDutyNow } from './on-duty-now'
import { UpcomingRides } from './upcoming-rides'

export default function TownHome({ params }: PageProps<'/[town]'>) {
  return (
    <PageTransition>
      <Suspense fallback={<Skeleton className="mt-4 h-8 w-56" />}>
        <HomeContent params={params} />
      </Suspense>
    </PageTransition>
  )
}

async function HomeContent({ params }: Pick<PageProps<'/[town]'>, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  return (
    <div className="flex flex-col gap-8 py-4">
      <h1 className="text-2xl font-semibold">Remises en {town.name}</h1>

      <section aria-labelledby="on-duty-title" className="flex flex-col gap-3">
        <h2 id="on-duty-title" className="text-lg font-semibold">
          De guardia ahora
        </h2>
        {/* The duty shift depends on the time: it is a dynamic hole. The skeleton leaves and the content appears. */}
        <Suspense
          fallback={
            <ViewTransition exit="disappear">
              <Skeleton className="h-44" />
            </ViewTransition>
          }
        >
          <ViewTransition enter="appear" default="none">
            <OnDutyNow town={town} />
          </ViewTransition>
        </Suspense>
      </section>

      <Suspense fallback={<Skeleton className="h-40" />}>
        <AvailableDrivers town={town} />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-48" />}>
        <UpcomingRides town={town} />
      </Suspense>
    </div>
  )
}
