import { Icon } from '@/components/icon'
import { cardStyles } from '@/components/ui/card'
import { Price } from '@/components/ui/price'
import type { Destination } from '@/lib/data/types'
import { fareAge, type DestinationFare } from '@/lib/domain/fares'
import { ageText } from '@/lib/domain/format'

/**
 * Price per destination with its age (spec 8.3). `referenceTime` is the cached reference time (ISO):
 * enough to count days without making the page dynamic. When every price has the same age and none
 * is stale (the town's fares page), the age is said once at the bottom instead of on every row.
 */
export function FareList({
  destinations,
  rows,
  referenceTime,
  markReference,
}: {
  destinations: Destination[]
  rows: DestinationFare[]
  referenceTime: string
  /** The profile points out which fare is the base one; on the fares page all of them are. */
  markReference: boolean
}) {
  const names = new Map(destinations.map((destination) => [destination.id, destination.name]))
  const now = new Date(referenceTime)
  const items = rows.map((row) => ({ ...row, age: row.fare ? fareAge(row.fare.updatedAt, now) : null }))
  const ages = new Set(items.flatMap(({ age }) => (age ? [ageText(age.days)] : [])))
  const sharedAge = !markReference && ages.size === 1 && items.every(({ age }) => !age?.stale) ? [...ages][0] : null

  return (
    <div className={cardStyles({ padding: 'none', className: 'overflow-hidden' })}>
      <dl className="flex flex-col divide-y divide-line">
        {items.map(({ destinationId, fare, isReference, age }) => (
          <div key={destinationId} className="flex min-h-16 items-center gap-3 px-4 py-3">
            <dt className="flex min-w-0 flex-1 items-center gap-3 font-semibold">
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-muted">
                <Icon name="mapPin" className="size-5" />
              </span>
              <span className="min-w-0">{names.get(destinationId)}</span>
            </dt>
            <dd className="shrink-0 text-right">
              {fare && age ? (
                <>
                  <Price pesos={fare.price} />
                  {sharedAge ? null : (
                    <span className="block text-xs text-muted">
                      {markReference && isReference ? 'Tarifa de referencia · ' : ''}
                      {ageText(age.days)}
                    </span>
                  )}
                  {age.stale ? <span className="block text-xs font-semibold text-amber-900 dark:text-amber-300">Puede estar desactualizada</span> : null}
                </>
              ) : (
                <span className="text-sm text-muted">Consultar</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {sharedAge ? (
        <p className="flex items-center gap-2 border-t border-line bg-background/50 px-4 py-3 text-xs text-muted">
          <Icon name="clock" className="size-4 shrink-0" />
          {sharedAge}
        </p>
      ) : null}
    </div>
  )
}
