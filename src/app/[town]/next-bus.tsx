import { NAV_LATERAL } from '@/components/page-transition'
import { Badge } from '@/components/ui/badge'
import { CardLink } from '@/components/ui/card'
import { IconTile } from '@/components/ui/icon-tile'
import { Icon } from '@/components/icon'
import { getBusTrips, getHolidays } from '@/lib/data/bus-schedules'
import type { Town } from '@/lib/data/types'
import { clockText, nextBusFromTown, waitText } from '@/lib/domain/bus-schedules'
import { serverNow } from '@/lib/time'

/** Up to this wait the card says "En 25 min"; further away, only the time. */
const SOON_MINUTES = 120

/**
 * The next bus to the town's most served destination, for the home page: when it leaves and from
 * where. It reads the request time, so it goes inside <Suspense>. Nothing when there are no buses.
 */
export async function NextBus({ town }: { town: Town }) {
  const [trips, holidays, now] = await Promise.all([getBusTrips(town.id), getHolidays(town.id), serverNow()])
  const next = nextBusFromTown(trips, town.id, now, town.config.timeZone, new Set(holidays))
  if (!next) return null
  const { destination, departure, day, minutesUntil } = next

  return (
    <CardLink
      href={`/${town.slug}/colectivos?destino=${destination.slug}`}
      transitionTypes={NAV_LATERAL}
      padding="sm"
      className="group flex items-center gap-4"
    >
      <IconTile icon="bus" size="md" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm text-muted">Próximo colectivo a {destination.locality}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display text-2xl leading-none font-bold tabular-nums">{clockText(departure.from.minutes)}</span>
          {/* The wrapper centers the badge on the time (Badge aligns itself to the start of a flex row). */}
          {day === 'tomorrow' ? (
            <span className="inline-flex">
              <Badge size="xs">Mañana</Badge>
            </span>
          ) : minutesUntil <= SOON_MINUTES ? (
            <span className="inline-flex">
              <Badge tone="accent" size="xs">
                {waitText(minutesUntil)}
              </Badge>
            </span>
          ) : null}
        </span>
        <span className="text-sm text-muted">
          {departure.company} · sale de {departure.from.name}
        </span>
      </span>
      <Icon
        name="chevronRight"
        className="size-5 shrink-0 text-muted transition-[translate] duration-200 ease-snappy motion-safe:group-hover:translate-x-0.5"
      />
    </CardLink>
  )
}
