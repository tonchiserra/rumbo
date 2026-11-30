import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { requireDriver } from '@/lib/auth/driver'
import { getFares } from '@/lib/data/fares'
import { listOwnFares } from '@/lib/data/panel'
import { serverNow } from '@/lib/time'
import { FaresForm, type FareRow } from './fares-form'

export const metadata: Metadata = { title: 'Tarifas' }

export default function PanelFaresPage() {
  return (
    <div className="flex flex-col gap-4 py-4">
      <h1 className="text-4xl font-bold tracking-tight">Mis tarifas</h1>
      <p className="text-sm text-muted">
        Tu precio por destino. Si dejás uno vacío, tu perfil muestra la tarifa de referencia de la localidad.
      </p>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Fares />
      </Suspense>
    </div>
  )
}

async function Fares() {
  const { driver } = await requireDriver('/panel/tarifas')
  // Destinations and base fares from the public cache; the own ones with the session (they may be hidden).
  const [{ destinations, fares }, own, now] = await Promise.all([getFares(driver.town.id), listOwnFares(driver.id), serverNow()])
  if (destinations.length === 0) {
    return <EmptyState title="Todavía no hay destinos cargados">La administración los carga para tu localidad.</EmptyState>
  }

  const base = new Map(fares.filter((fare) => fare.driverId === null).map((fare) => [fare.destinationId, fare.price]))
  const ownByDestination = new Map(own.map((fare) => [fare.destinationId, fare]))
  const rows: FareRow[] = destinations.map((destination) => ({
    destinationId: destination.id,
    name: destination.name,
    basePrice: base.get(destination.id) ?? null,
    own: ownByDestination.get(destination.id) ?? null,
  }))
  return <FaresForm rows={rows} now={now.toISOString()} disabled={driver.status === 'suspended'} />
}
