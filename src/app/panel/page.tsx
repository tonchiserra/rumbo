import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { EmptyState } from '@/components/ui/empty-state'
import { IconTile } from '@/components/ui/icon-tile'
import { ListRowLink } from '@/components/ui/list-row'
import { Skeleton } from '@/components/ui/skeleton'
import { canBeAvailable, requireDriver } from '@/lib/auth/driver'
import { APP_NAME } from '@/lib/config/app'
import { getOwnAvailability } from '@/lib/data/panel'
import { getSessionOpenRideRequests } from '@/lib/data/ride-requests'
import { isAvailable } from '@/lib/domain/availability'
import { serverNow } from '@/lib/time'
import { AvailabilityControl } from './availability-control'

// The layout's title template only applies to child segments, not to the page of its own segment.
export const metadata: Metadata = { title: { absolute: `Estado · Mi panel · ${APP_NAME}` } }

export default function PanelHome() {
  return (
    <div className="flex flex-col gap-6 py-4 @2xl:max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight">Mi estado</h1>
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Status />
      </Suspense>
    </div>
  )
}

async function Status() {
  const { driver } = await requireDriver('/panel')
  if (!canBeAvailable(driver)) {
    return (
      <EmptyState title="Todavía no podés marcarte disponible">
        Vas a poder cuando tu perfil esté publicado en el sitio.
      </EmptyState>
    )
  }

  const [availableUntil, now, requests] = await Promise.all([getOwnAvailability(driver.id), serverNow(), getSessionOpenRideRequests()])
  return (
    <>
      <ListRowLink
        href="/panel/pedidos"
        leading={<IconTile icon="bell" tone={requests.length > 0 ? 'accent' : 'neutral'} />}
        title="Pedidos de viaje"
        description={
          requests.length === 0 ? 'Ninguno abierto ahora' : requests.length === 1 ? '1 pedido abierto ahora' : `${requests.length} pedidos abiertos ahora`
        }
      />
      <AvailabilityControl
        availableUntil={availableUntil && isAvailable(availableUntil, now) ? availableUntil : null}
        config={driver.town.config}
      />
      <Link href={`/${driver.town.slug}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-ink">
        Ver el inicio del sitio
      </Link>
    </>
  )
}
