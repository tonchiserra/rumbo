import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AddDriverForm } from '@/components/admin/add-driver-form'
import { AdminDriverCard } from '@/components/admin/admin-driver-card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { adminContext } from '@/lib/admin/context'
import { listAdminDrivers } from '@/lib/admin/drivers'
import { unwrap } from '@/lib/admin/query'
import { listServices } from '@/lib/data/services'
import { splitForAdmin } from '@/lib/domain/driver-admin'
import { serverNow } from '@/lib/time'

export const metadata: Metadata = { title: 'Conductores' }

export default function AdminDriversPage() {
  return (
    <div className="flex flex-col gap-6 py-4">
      <h1 className="text-4xl font-bold tracking-tight">Conductores</h1>
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <DriversContent />
      </Suspense>
    </div>
  )
}

async function DriversContent() {
  const { supabase, town } = await adminContext('/admin/conductores')
  const now = await serverNow()
  const [drivers, services] = await Promise.all([listAdminDrivers(supabase, town.id, now), listServices()])
  const { pending, others } = splitForAdmin(unwrap(drivers, 'the drivers'))

  return (
    <>
      <section aria-labelledby="pending-title" className="flex flex-col gap-3">
        <h2 id="pending-title" className="text-xl font-semibold">
          Pendientes de aprobación ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <EmptyState title="No hay registros para revisar" />
        ) : (
          <ul className="grid gap-3 @2xl:grid-cols-2">
            {pending.map((driver) => (
              <li key={driver.id}>
                <AdminDriverCard driver={driver} town={town} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="add-title" className="flex flex-col gap-3">
        <h2 id="add-title" className="text-xl font-semibold">
          Agregar conductor
        </h2>
        <details className="rounded-3xl bg-surface p-5 shadow-card">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium">Cargar un conductor nuevo</summary>
          <div className="mt-3">
            <AddDriverForm services={services} />
          </div>
        </details>
      </section>

      <section aria-labelledby="all-title" className="flex flex-col gap-3">
        <h2 id="all-title" className="text-xl font-semibold">
          Todos los conductores ({others.length})
        </h2>
        {others.length === 0 ? (
          <EmptyState title="Todavía no hay conductores cargados" />
        ) : (
          <ul className="grid gap-3 @2xl:grid-cols-2">
            {others.map((driver) => (
              <li key={driver.id}>
                <AdminDriverCard driver={driver} town={town} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
