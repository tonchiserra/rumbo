import { Icon } from '@/components/icon'
import { NAV_LATERAL } from '@/components/page-transition'
import { CardLink } from '@/components/ui/card'
import { IconTile } from '@/components/ui/icon-tile'
import { Price } from '@/components/ui/price'
import { getFares } from '@/lib/data/fares'
import type { Town } from '@/lib/data/types'
import { baseFares } from '@/lib/domain/fares'

const COUNT = 3

/**
 * How much a ride costs, at a glance: the town's base fare of the first destinations, linking to
 * the full list. Cached with the fares (no request time). Nothing when there are no fares yet.
 */
export async function FaresGlance({ town }: { town: Town }) {
  const { destinations, fares } = await getFares(town.id)
  const rows = baseFares(destinations, fares).slice(0, COUNT)
  if (rows.length === 0) return null

  return (
    <CardLink href={`/${town.slug}/tarifas`} transitionTypes={NAV_LATERAL} padding="sm" className="group flex flex-col gap-3">
      <span className="flex items-center gap-4">
        <IconTile icon="banknote" size="md" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-semibold">Tarifas de referencia</span>
          <span className="text-sm text-muted">Lo que suele costar un remis</span>
        </span>
        <Icon
          name="chevronRight"
          className="size-5 shrink-0 text-muted transition-[translate] duration-200 ease-snappy motion-safe:group-hover:translate-x-0.5"
        />
      </span>
      <span className="flex flex-col divide-y divide-line rounded-2xl bg-background px-3">
        {rows.map((row) => (
          <span key={row.destinationId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0 truncate">{row.name}</span>
            <Price pesos={row.price} size="sm" />
          </span>
        ))}
      </span>
    </CardLink>
  )
}
