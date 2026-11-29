import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmptyState } from '@/components/empty-state'
import { FareList } from '@/components/fare-list'
import { PageTransition } from '@/components/page-transition'
import { Skeleton } from '@/components/skeleton'
import { getFares } from '@/lib/data/fares'
import { getTownOrNotFound } from '@/lib/data/towns'
import { resolveFares } from '@/lib/domain/fares'
import { referenceTime } from '@/lib/time'

export const metadata: Metadata = { title: 'Tarifas' }

type Props = PageProps<'/[town]/tarifas'>

export default function FaresPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Tarifas de referencia</h1>
        <p className="text-sm opacity-80">
          Precios base de la localidad. Cada conductor puede tener su propio precio: lo ves en su perfil.
        </p>
        <Suspense fallback={<Skeleton className="h-56" />}>
          <Fares params={params} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

async function Fares({ params }: Pick<Props, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  const [{ destinations, fares }, reference] = await Promise.all([getFares(town.id), referenceTime()])
  const base = fares.filter((fare) => fare.driverId === null)

  if (destinations.length === 0 || base.length === 0) return <EmptyState title="Todavía no hay tarifas cargadas" />

  const rows = resolveFares(
    destinations.map((destination) => destination.id),
    [],
    base,
  )
  return <FareList destinations={destinations} rows={rows} referenceTime={reference} markReference={false} />
}
