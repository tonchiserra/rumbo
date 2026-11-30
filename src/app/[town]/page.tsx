import { Suspense, ViewTransition } from 'react'
import { PageTransition } from '@/components/page-transition'
import { Skeleton } from '@/components/ui/skeleton'
import { getTownOrNotFound } from '@/lib/data/towns'
import { AvailableDrivers } from './available-drivers'
import { OnDutyNow } from './on-duty-now'
import { UpcomingRides } from './upcoming-rides'

export default function TownHome({ params }: PageProps<'/[town]'>) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <div className="py-5">
            <OnDutySkeleton />
          </div>
        }
      >
        <HomeContent params={params} />
      </Suspense>
    </PageTransition>
  )
}

/** Same size as the on-duty card plus the next-shift row, so nothing jumps when they arrive. */
function OnDutySkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-50" />
      <Skeleton className="h-[4.375rem] rounded-2xl" />
    </div>
  )
}

/**
 * The page opens on who to call right now (spec 6), with no title above: the headings are for
 * screen readers and the outline, the card speaks for itself. Each streamed part rises in when it arrives.
 */
async function HomeContent({ params }: Pick<PageProps<'/[town]'>, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  return (
    <div className="flex flex-col gap-8 py-5 @3xl:grid @3xl:grid-cols-2 @3xl:items-start @3xl:gap-x-8">
      <h1 className="sr-only">Remises en {town.name}</h1>

      <div className="flex flex-col gap-8">
        <section aria-labelledby="on-duty-title">
          <h2 id="on-duty-title" className="sr-only">
            De guardia ahora
          </h2>
          {/* The duty shift depends on the time: it is a dynamic hole. The skeleton leaves and the content appears. */}
          <Suspense
            fallback={
              <ViewTransition exit="disappear">
                <OnDutySkeleton />
              </ViewTransition>
            }
          >
            <ViewTransition enter="appear" default="none">
              <OnDutyNow town={town} />
            </ViewTransition>
          </Suspense>
        </section>

        <Suspense
          fallback={
            <ViewTransition exit="disappear">
              <Skeleton className="h-40" />
            </ViewTransition>
          }
        >
          <ViewTransition enter="appear" default="none">
            <AvailableDrivers town={town} />
          </ViewTransition>
        </Suspense>
      </div>

      <Suspense
        fallback={
          <ViewTransition exit="disappear">
            <Skeleton className="h-48" />
          </ViewTransition>
        }
      >
        <ViewTransition enter="appear" default="none">
          <UpcomingRides town={town} />
        </ViewTransition>
      </Suspense>
    </div>
  )
}
