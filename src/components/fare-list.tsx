import type { Destination } from '@/lib/data/types'
import { fareAge, type DestinationFare } from '@/lib/domain/fares'
import { ageText, formatPrice } from '@/lib/domain/format'

/**
 * Price per destination with its age (spec 8.3). `referenceTime` is the cached reference time (ISO):
 * enough to count days without making the page dynamic.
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
  return (
    <dl className="flex flex-col divide-y divide-black/10 rounded-2xl border border-black/10">
      {rows.map(({ destinationId, fare, isReference }) => {
        const age = fare ? fareAge(fare.updatedAt, now) : null
        return (
          <div key={destinationId} className="flex items-start justify-between gap-3 px-4 py-3">
            <dt className="font-medium">{names.get(destinationId)}</dt>
            <dd className="text-right">
              {fare && age ? (
                <>
                  <span className="font-semibold">{formatPrice(fare.price)}</span>
                  <span className="block text-xs opacity-80">
                    {markReference && isReference ? 'Tarifa de referencia · ' : ''}
                    {ageText(age.days)}
                  </span>
                  {age.stale ? <span className="block text-xs font-medium">Puede estar desactualizada</span> : null}
                </>
              ) : (
                <span className="text-sm opacity-80">Consultar</span>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
