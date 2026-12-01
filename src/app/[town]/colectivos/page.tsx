import type { Metadata } from 'next'
import { Suspense, ViewTransition } from 'react'
import { PageTransition } from '@/components/page-transition'
import { Badge } from '@/components/ui/badge'
import { Card, cardStyles } from '@/components/ui/card'
import { ChipLink } from '@/components/ui/chip'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { TabNav } from '@/components/ui/tab-nav'
import { getBusFares, getBusTrips, getHolidays } from '@/lib/data/bus-schedules'
import { getTownOrNotFound } from '@/lib/data/towns'
import {
  type BusConnection,
  clockText,
  connections,
  destinationsFrom,
  durationText,
  faresByCompany,
  faresTo,
  nextDepartures,
  SERVICE_DAYS,
  serviceDayOf,
  timetable,
  townLocality,
} from '@/lib/domain/bus-schedules'
import { localParts, toIsoDate } from '@/lib/domain/time-zone'
import { serverNow } from '@/lib/time'
import { FareSummary, FaresSection } from './bus-fares'
import { BusTimetable } from './bus-timetable'
import { DepartureRow } from './departure-row'

export const metadata: Metadata = { title: 'Colectivos' }

type Props = PageProps<'/[town]/colectivos'>

const NEXT_COUNT = 4

export default function BusesPage({ params, searchParams }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-5">
        <h1 className="sr-only">Colectivos</h1>
        <Suspense
          fallback={
            <ViewTransition exit="disappear">
              <div className="flex flex-col gap-4">
                <Skeleton className="h-11 w-64 rounded-full" />
                <Skeleton className="h-11 rounded-2xl" />
                <Skeleton className="h-56" />
              </div>
            </ViewTransition>
          }
        >
          <ViewTransition enter="appear" default="none">
            <BusSchedule params={params} searchParams={searchParams} />
          </ViewTransition>
        </Suspense>
      </div>
    </PageTransition>
  )
}

/**
 * Pick a destination (`?destino=`), then the way there or back (`?sentido=vuelta`): the next
 * departures first, what the ticket costs, then the full timetable by day type and every ticket
 * price of the town. A holiday runs the sunday schedule.
 */
async function BusSchedule({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ town: slug }, search] = await Promise.all([params, searchParams])
  const town = await getTownOrNotFound(slug)
  const [trips, holidayList, fares, now] = await Promise.all([
    getBusTrips(town.id),
    getHolidays(town.id),
    getBusFares(town.id),
    serverNow(),
  ])
  const destinations = destinationsFrom(trips, town.id)
  const home = townLocality(trips, town.id)
  const fareGroups = faresByCompany(fares)

  if (destinations.length === 0 || !home) {
    return (
      <div className="flex flex-col gap-6">
        <EmptyState icon="bus" title="Todavía no hay horarios de colectivos cargados" />
        <FaresSection groups={fareGroups} town={town.name} now={now} />
      </div>
    )
  }

  const destination = destinations.find((item) => item.slug === search.destino) ?? destinations[0]!
  const back = search.sentido === 'vuelta'
  const holidays = new Set(holidayList)
  const timeZone = town.config.timeZone
  const local = localParts(now, timeZone)
  const today = toIsoDate(local)
  const nowMinutes = local.hour * 60 + local.minute

  const list = back
    ? connections(trips, (visit) => visit.locality === destination.locality, home)
    : connections(trips, (visit) => visit.townId === town.id, destination.locality)
  const next = nextDepartures(list, now, timeZone, holidays, NEXT_COUNT)
  const timetables = Object.fromEntries(SERVICE_DAYS.map((day) => [day, timetable(list, day, today)])) as Record<
    (typeof SERVICE_DAYS)[number],
    BusConnection[]
  >

  const base = `/${town.slug}/colectivos`
  const query = (destino: string, vuelta: boolean) => `${base}?destino=${destino}${vuelta ? '&sentido=vuelta' : ''}`

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <nav aria-label="Destinos" className="-mx-5 overflow-x-auto px-5">
          <ul className="flex w-max gap-2">
            {destinations.map((item) => (
              <li key={item.slug}>
                <ChipLink href={query(item.slug, back)} scroll={false} current={item.slug === destination.slug}>
                  {item.locality}
                </ChipLink>
              </li>
            ))}
          </ul>
        </nav>
        <TabNav
          label="Sentido"
          indicatorName="bus-direction-indicator"
          scroll={false}
          active={back ? 'back' : 'there'}
          items={[
            { key: 'there', href: query(destination.slug, false), label: `Ida a ${destination.locality}` },
            { key: 'back', href: query(destination.slug, true), label: `Vuelta a ${home}` },
          ]}
        />
      </div>

      <section aria-labelledby="next-title" className="flex flex-col gap-3">
        <h2 id="next-title" className="text-xl font-semibold">
          {next.day === 'today' ? 'Próximas salidas' : 'Mañana'}
          {next.day === 'tomorrow' ? <span className="ml-2 font-sans text-sm font-normal text-muted">Hoy no quedan más</span> : null}
        </h2>
        {next.departures.length === 0 ? (
          <EmptyState icon="bus" title="No hay salidas cargadas en este sentido" />
        ) : (
          <>
            <NextDeparture departure={next.departures[0]!} />
            {next.departures.length > 1 ? (
              <ul className={cardStyles({ padding: 'none', elevation: 'row', className: 'divide-y divide-line' })}>
                {next.departures.slice(1).map((departure) => (
                  <DepartureRow key={departure.id} departure={departure} />
                ))}
              </ul>
            ) : null}
          </>
        )}
      </section>

      <FareSummary fares={faresTo(fares, destination.slug)} route={`${home} – ${destination.locality}`} />

      <section aria-labelledby="timetable-title" className="flex flex-col gap-3">
        <h2 id="timetable-title" className="text-xl font-semibold">
          Horario completo
        </h2>
        <BusTimetable timetables={timetables} today={serviceDayOf(today, holidays)} nowMinutes={nowMinutes} />
      </section>

      <FaresSection groups={fareGroups} town={home} now={now} />
    </div>
  )
}

/** The very next one, in large: when it leaves and from where, when it arrives and where. */
function NextDeparture({ departure }: { departure: BusConnection }) {
  return (
    <Card as="article" aria-label={`Próximo colectivo, ${departure.company}`} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-4xl leading-none font-bold tabular-nums">{clockText(departure.from.minutes)}</p>
        <Badge tone="accent">Próximo</Badge>
      </div>
      <p className="font-semibold">
        {departure.company}
        {departure.route ? <span className="font-normal text-muted"> · {departure.route}</span> : null}
      </p>
      <ol className="flex flex-col gap-1 text-sm text-muted">
        <li>
          Sale de <span className="font-medium text-foreground">{departure.from.name}</span>
        </li>
        <li>
          Llega a las <span className="font-semibold text-foreground tabular-nums">{clockText(departure.to.minutes)}</span> a{' '}
          <span className="font-medium text-foreground">{departure.to.name}</span> ·{' '}
          {durationText(departure.to.minutes - departure.from.minutes)}
        </li>
      </ol>
      {departure.notes ? <p className="text-sm text-muted">{departure.notes}</p> : null}
    </Card>
  )
}
