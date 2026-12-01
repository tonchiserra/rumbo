import Link from 'next/link'
import { Suspense, ViewTransition } from 'react'
import { NAV_LATERAL, PageTransition } from '@/components/page-transition'
import { Section } from '@/components/ui/section'
import { Skeleton } from '@/components/ui/skeleton'
import { getTownOrNotFound } from '@/lib/data/towns'
import { AvailableDrivers } from './available-drivers'
import { DriverInvite } from './driver-invite'
import { FaresGlance } from './fares-glance'
import { HomeHeader } from './home-header'
import { MoreWays } from './more-ways'
import { NextBus } from './next-bus'
import { OnDutyNow } from './on-duty-now'
import { RequestRideEntry } from './request-ride-entry'
import { Shortcuts } from './shortcuts'
import { UpcomingRides } from './upcoming-rides'

export default function TownHome({ params }: PageProps<'/[town]'>) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <div className="flex flex-col gap-6 py-4">
            <Skeleton className="h-14 w-48 rounded-full" />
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
 * A streamed part: its skeleton leaves and the content rises in when it arrives. Each part reads
 * its own data (some of it with the request time), so the slow ones never hold back the others.
 */
function Streamed({ fallback, children }: { fallback: React.ReactNode; children: React.ReactNode }) {
  return (
    <Suspense fallback={<ViewTransition exit="disappear">{fallback}</ViewTransition>}>
      <ViewTransition enter="appear" default="none">
        {children}
      </ViewTransition>
    </Suspense>
  )
}

/**
 * The home page, like the home of a ride app (spec 6): where you are on top (to switch town), "¿A
 * dónde vas?" (request a ride), then the quick action (call the driver on duty), shortcuts, what is handy to know right now (the
 * next bus, what a ride costs), who else is available, the shared rides and the other ways to get
 * around, with photos. On wide screens the first parts sit in two columns.
 */
async function HomeContent({ params }: Pick<PageProps<'/[town]'>, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  return (
    <div className="flex flex-col gap-8 py-4">
      <h1 className="sr-only">Remises en {town.name}</h1>
      <HomeHeader town={town} />
      <RequestRideEntry town={town.slug} />

      <div className="flex flex-col gap-8 @3xl:grid @3xl:grid-cols-2 @3xl:items-start @3xl:gap-x-8">
        <div className="flex flex-col gap-8">
          <Section
            id="on-duty"
            title="De guardia ahora"
            action={
              <Link href={`/${town.slug}/guardias`} transitionTypes={NAV_LATERAL} className="text-sm font-semibold text-accent-ink">
                Ver guardias
              </Link>
            }
          >
            {/* The duty shift depends on the time: it is a dynamic hole inside the cached page. */}
            <Streamed fallback={<OnDutySkeleton />}>
              <OnDutyNow town={town} />
            </Streamed>
          </Section>

          <Shortcuts town={town.slug} />

          <Section id="handy" title="Para tener a mano">
            <div className="flex flex-col gap-3">
              <Streamed fallback={<Skeleton className="h-[6.25rem]" />}>
                <NextBus town={town} />
              </Streamed>
              <Streamed fallback={<Skeleton className="h-48" />}>
                <FaresGlance town={town} />
              </Streamed>
            </div>
          </Section>
        </div>

        <div className="flex flex-col gap-8">
          <Streamed fallback={<Skeleton className="h-40" />}>
            <AvailableDrivers town={town} />
          </Streamed>
          <Streamed fallback={<Skeleton className="h-48" />}>
            <UpcomingRides town={town} />
          </Streamed>
        </div>
      </div>

      <MoreWays town={town.slug} />
      <DriverInvite townName={town.name} />
    </div>
  )
}
