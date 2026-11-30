import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AddDestinationForm } from '@/components/admin/add-destination-form'
import { DestinationEditor } from '@/components/admin/destination-editor'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { adminContext } from '@/lib/admin/context'
import { listAdminDestinations } from '@/lib/admin/fares'
import { unwrap } from '@/lib/admin/query'
import { fareAge } from '@/lib/domain/fares'
import { ageText } from '@/lib/domain/format'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Tarifas' }

export default function AdminFaresPage() {
  return (
    <div className="flex flex-col gap-6 py-4 @2xl:max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight">Tarifas</h1>
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <FaresContent />
      </Suspense>
    </div>
  )
}

async function FaresContent() {
  const { supabase, town } = await adminContext('/admin/tarifas')
  const [read, now] = await Promise.all([listAdminDestinations(supabase, town.id), serverNow()])
  const destinations = unwrap(read, 'the destinations')

  return (
    <>
      <p className="text-sm text-muted">
        Son las tarifas de referencia de {town.name}. Se ven en{' '}
        <Link href={`/${town.slug}/tarifas`} className="underline font-semibold text-accent-ink">
          la página de tarifas
        </Link>{' '}
        y en el perfil de cada conductor que no cargó la suya.
      </p>

      <section aria-labelledby="destinations-title" className="flex flex-col gap-3">
        <h2 id="destinations-title" className="text-xl font-semibold">
          Destinos
        </h2>
        {destinations.length === 0 ? (
          <EmptyState title="Todavía no hay destinos" />
        ) : (
          <ol className="flex flex-col gap-3">
            {destinations.map((destination, index) => {
              const age = destination.baseFare ? fareAge(destination.baseFare.updatedAt, now) : null
              return (
                <li key={destination.id}>
                  <DestinationEditor
                    destination={destination}
                    isFirst={index === 0}
                    isLast={index === destinations.length - 1}
                    age={age ? { text: ageText(age.days), stale: age.stale } : null}
                  />
                </li>
              )
            })}
          </ol>
        )}
      </section>

      <section aria-labelledby="new-destination-title" className="flex flex-col gap-3">
        <h2 id="new-destination-title" className="text-xl font-semibold">
          Agregar destino
        </h2>
        <AddDestinationForm />
      </section>
    </>
  )
}
