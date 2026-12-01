import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { Icon } from '@/components/icon'
import { NAV_BACK, NAV_FORWARD, PageTransition } from '@/components/page-transition'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/ui/icon-tile'
import { ListRowLink } from '@/components/ui/list-row'
import { Notice } from '@/components/ui/notice'
import { Skeleton } from '@/components/ui/skeleton'
import { requireUser } from '@/lib/auth/session'
import { getLastRideRequestContact, getLatestOwnRideRequest, getOpenOwnRideRequest } from '@/lib/data/ride-requests'
import { getTownOrNotFound } from '@/lib/data/towns'
import { formatPhone } from '@/lib/domain/phone'
import { RIDE_REQUEST_WAIT_MINUTES } from '@/lib/domain/ride-requests'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { serverNow } from '@/lib/time'
import { RideRequestForm } from './ride-request-form'

export const metadata: Metadata = { title: 'Pedir un remis', robots: { index: false, follow: false } }

type Props = PageProps<'/[town]/pedir'>

/** A request from the last hours is still worth showing (accepted) or starting the next one from (expired). */
const RECENT_MS = 3 * 3_600_000

export default function RequestRidePage({ params }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-5 py-5 @2xl:max-w-2xl">
        <Suspense fallback={<Skeleton className="h-[40rem]" />}>
          <RequestRide params={params} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

/** Needs an account: without a session it goes to /ingresar and comes back here (`?volver=`). */
async function RequestRide({ params }: Pick<Props, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  const user = await requireUser(`/${town.slug}/pedir`)
  const supabase = await createServerSupabaseClient()

  // One request at a time: an open one is where the passenger waits.
  const open = await getOpenOwnRideRequest(supabase, user.id)
  if (open) redirect(`/${open.townSlug}/pedir/${open.id}`)

  const now = await serverNow()
  const [latest, contact] = await Promise.all([
    getLatestOwnRideRequest(supabase, { userId: user.id, townId: town.id, since: new Date(now.getTime() - RECENT_MS) }),
    getLastRideRequestContact(supabase, user.id),
  ])
  // After an expired or cancelled request the next one starts from the same addresses.
  const retry = latest && latest.status !== 'accepted' ? latest : null

  return (
    <>
      <Link
        href={`/${town.slug}`}
        transitionTypes={NAV_BACK}
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-accent-ink"
      >
        <Icon name="arrowLeft" className="size-5" />
        Volver al inicio
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Pedí un remis</h1>
        <p className="text-sm text-muted">
          Les llega a los conductores de {town.name}. El primero que lo acepte te escribe por WhatsApp.
        </p>
      </div>

      {latest?.status === 'accepted' ? (
        <ListRowLink
          href={`/${town.slug}/pedir/${latest.id}`}
          transitionTypes={NAV_FORWARD}
          leading={<IconTile icon="car" tone="accent" />}
          title="Tu último pedido fue aceptado"
          description={`${latest.origin} → ${latest.destination}`}
        />
      ) : null}

      <Card className="flex flex-col gap-4">
        <RideRequestForm
          town={town.slug}
          defaults={{
            origin: retry?.origin ?? '',
            destination: retry?.destination ?? '',
            contactName: contact?.name ?? '',
            contactPhone: contact ? formatPhone(contact.phone) : '',
          }}
        />
      </Card>

      <Notice tone="info" live={false} title="Cómo funciona">
        Cuando un conductor acepta, te avisamos en esta pantalla y te pasamos su contacto. Si en {RIDE_REQUEST_WAIT_MINUTES} minutos
        nadie lo toma, el pedido vence y podés llamar a quien está de guardia.
      </Notice>
    </>
  )
}
