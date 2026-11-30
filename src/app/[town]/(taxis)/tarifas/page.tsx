import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense, ViewTransition } from 'react'
import { FareList } from '@/components/fare-list'
import { Icon } from '@/components/icon'
import { NAV_LATERAL, PageTransition } from '@/components/page-transition'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { getFares } from '@/lib/data/fares'
import { getTownOrNotFound } from '@/lib/data/towns'
import { resolveFares } from '@/lib/domain/fares'
import { referenceTime } from '@/lib/time'

export const metadata: Metadata = { title: 'Tarifas' }

type Props = PageProps<'/[town]/tarifas'>

export default function FaresPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-5 @2xl:max-w-2xl">
        <h1 className="sr-only">Tarifas de referencia</h1>
        <Suspense
          fallback={
            <ViewTransition exit="disappear">
              <Skeleton className="h-80" />
            </ViewTransition>
          }
        >
          <ViewTransition enter="appear" default="none">
            <Fares params={params} />
          </ViewTransition>
        </Suspense>
      </div>
    </PageTransition>
  )
}

/** The town's base fare per destination and, below, why a driver's price can differ. */
async function Fares({ params }: Pick<Props, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  const [{ destinations, fares }, reference] = await Promise.all([getFares(town.id), referenceTime()])
  const base = fares.filter((fare) => fare.driverId === null)

  if (destinations.length === 0 || base.length === 0) {
    return <EmptyState icon="banknote" title="Todavía no hay tarifas cargadas" />
  }

  const rows = resolveFares(
    destinations.map((destination) => destination.id),
    [],
    base,
  )
  return (
    <div className="flex flex-col gap-4">
      <FareList destinations={destinations} rows={rows} referenceTime={reference} markReference={false} />
      <p className="flex gap-2 px-1 text-sm text-muted">
        <Icon name="circleInfo" className="mt-px size-4.5 shrink-0" />
        <span>
          Son precios de referencia del pueblo. Cada conductor puede tener el suyo: lo ves en su perfil.{' '}
          <Link href={`/${town.slug}/conductores`} transitionTypes={NAV_LATERAL} className="font-semibold text-accent-ink underline underline-offset-2">
            Ver conductores
          </Link>
        </span>
      </p>
    </div>
  )
}
