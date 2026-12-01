import { Icon } from '@/components/icon'
import { cardStyles } from '@/components/ui/card'
import { Price } from '@/components/ui/price'
import { Section } from '@/components/ui/section'
import type { BusFare, CompanyFares } from '@/lib/domain/bus-schedules'
import { fareAge } from '@/lib/domain/fares'
import { ageText } from '@/lib/domain/format'

/** "Actualizado hace 25 días", or a warning when the price list is older than two months. */
function listAge(updatedOn: string, now: Date): string {
  const { days, stale } = fareAge(updatedOn, now)
  return stale ? `${ageText(days)}: puede estar desactualizado` : ageText(days)
}

/**
 * What a ticket between the town and the chosen destination costs, next to its departures: one row
 * per company that publishes a price for it. Nothing when no company does.
 */
export function FareSummary({ fares, route }: { fares: readonly BusFare[]; route: string }) {
  if (fares.length === 0) return null
  return (
    <div className={cardStyles({ padding: 'none', elevation: 'row' })}>
      <p className="flex items-center gap-2 px-4 pt-3 text-sm font-semibold text-muted">
        <Icon name="banknote" className="size-5" />
        Boleto {route}
      </p>
      <ul aria-label={`Precio del boleto ${route}`} className="flex flex-col divide-y divide-line">
        {fares.map((fare) => (
          <li key={fare.company} className="flex min-h-12 items-center gap-3 px-4 py-2.5">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{fare.company}</span>
              {fare.cashOnly ? <span className="text-sm text-muted">Solo en efectivo</span> : null}
            </span>
            <Price pesos={fare.price} size="sm" />
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Every ticket price of the town, per company, from the cheapest: also the localities without loaded
 * schedules. Below each list, how old it is and whether the company only takes cash.
 */
export function FaresSection({ groups, town, now }: { groups: readonly CompanyFares[]; town: string; now: Date }) {
  if (groups.length === 0) return null
  return (
    <Section id="bus-fares" title="Precios del boleto">
      {groups.map((group) => (
        <div key={group.company} className="flex flex-col gap-2">
          <h3 className="text-base font-semibold">
            {group.company} <span className="font-sans text-sm font-normal text-muted">desde {town}</span>
          </h3>
          <div className={cardStyles({ padding: 'none', className: 'overflow-hidden' })}>
            <dl className="flex flex-col divide-y divide-line">
              {group.fares.map((fare) => (
                <div key={fare.destination} className="flex min-h-12 items-center gap-3 px-4 py-2.5">
                  <dt className="min-w-0 flex-1 font-medium">{fare.destination}</dt>
                  <dd className="shrink-0 text-right">
                    <Price pesos={fare.price} size="sm" />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="text-sm text-muted">
            {listAge(group.updatedOn, now)}
            {group.cashOnly ? ' · Boletos solo en efectivo' : ''}
          </p>
        </div>
      ))}
    </Section>
  )
}
