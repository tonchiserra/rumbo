import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ContactButtons } from '@/components/contact-buttons'
import { DriverAvatar } from '@/components/driver-avatar'
import { Icon } from '@/components/icon'
import { LiveRefresh } from '@/components/live-refresh'
import { NotificationToggle } from '@/components/notification-toggle'
import { NAV_BACK, NAV_FORWARD, PageTransition } from '@/components/page-transition'
import { RideRequestRoute } from '@/components/ride-request-route'
import { Badge } from '@/components/ui/badge'
import { ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { AppNotification } from '@/lib/browser/notifications'
import { requireUser } from '@/lib/auth/session'
import { APP_NAME } from '@/lib/config/app'
import { getOwnRideRequest, type PassengerRideRequest } from '@/lib/data/ride-requests'
import { getTownOrNotFound } from '@/lib/data/towns'
import type { Town } from '@/lib/data/types'
import { firstName } from '@/lib/domain/contact'
import { shortTime } from '@/lib/domain/format'
import {
  passengersText,
  passengerToDriverMessage,
  RIDE_REQUEST_WAIT_MINUTES,
  rideRequestState,
  rideRequestTopic,
  type RideRequestState,
} from '@/lib/domain/ride-requests'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { serverNow } from '@/lib/time'
import { isRideRequestId } from '@/lib/validation/ride-request'
import { CancelRequest } from './cancel-request'
import { RememberRequest } from './remember-request'
import { RequestAlert } from './request-alert'

export const metadata: Metadata = { title: 'Tu pedido', robots: { index: false, follow: false } }

type Props = PageProps<'/[town]/pedir/[id]'>

export default function RideRequestPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-5 py-5 @2xl:max-w-2xl">
        <Suspense fallback={<Skeleton className="h-[32rem]" />}>
          <RideRequestStatus params={params} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

const HEADINGS: Record<RideRequestState, (request: PassengerRideRequest) => string> = {
  searching: () => 'Buscando conductor…',
  accepted: (request) => (request.driver ? `¡${firstName(request.driver.name)} aceptó tu pedido!` : '¡Aceptaron tu pedido!'),
  expired: () => 'Nadie tomó tu pedido',
  cancelled: () => 'Cancelaste el pedido',
}

/**
 * Where the passenger waits (spec "Ride requests"). Only the owner sees it (RLS and the user_id
 * filter); anyone else gets a 404. It refreshes live when the request changes and at its expiry.
 */
async function RideRequestStatus({ params }: Pick<Props, 'params'>) {
  const { town: slug, id } = await params
  const town = await getTownOrNotFound(slug)
  const user = await requireUser(`/${town.slug}/pedir/${id}`)
  if (!isRideRequestId(id)) notFound()
  const supabase = await createServerSupabaseClient()
  const request = await getOwnRideRequest(supabase, { userId: user.id, townId: town.id, requestId: id })
  if (!request) notFound()

  const now = await serverNow()
  const state = rideRequestState(request, now.getTime())
  const url = `/${town.slug}/pedir/${request.id}`
  const notifications: Partial<Record<RideRequestState, AppNotification>> = {
    accepted: {
      title: HEADINGS.accepted(request),
      body: request.driver ? `${request.driver.name} va a buscarte a ${request.origin}. Escribile o llamá.` : `Van a buscarte a ${request.origin}.`,
      url,
      tag: `ride-request-${request.id}`,
    },
    expired: {
      title: 'Nadie tomó tu pedido',
      body: 'Probá de nuevo o llamá a quien está de guardia.',
      url,
      tag: `ride-request-${request.id}`,
    },
  }

  return (
    // Always the same wrapper, so RequestAlert keeps the previous state across live refreshes.
    <LiveRefresh topic={rideRequestTopic(request.id)} refreshAt={state === 'searching' ? request.expiresAt : null} className="flex flex-col gap-5">
      <RequestAlert state={state} notifications={notifications} />
      <RememberRequest id={request.id} town={town.slug} expiresAt={request.expiresAt} state={state} />
      <Link
        href={`/${town.slug}`}
        transitionTypes={NAV_BACK}
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-accent-ink"
      >
        <Icon name="arrowLeft" className="size-5" />
        Volver al inicio
      </Link>

      <div aria-live="polite" className="flex flex-col gap-5">
        <h1 className="text-3xl font-bold tracking-tight">{HEADINGS[state](request)}</h1>
        {state === 'searching' ? <Searching request={request} town={town} /> : null}
        {state === 'accepted' ? <Accepted request={request} town={town} /> : null}
        {state === 'expired' ? <Finished town={town} expired /> : null}
        {state === 'cancelled' ? <Finished town={town} expired={false} /> : null}
      </div>

      <Card as="section" aria-labelledby="request-summary-title" padding="md" className="flex flex-col gap-3">
        <h2 id="request-summary-title" className="sr-only">
          Tu pedido
        </h2>
        <RideRequestRoute origin={request.origin} destination={request.destination} />
        <p className="text-sm text-muted">
          {passengersText(request.passengers)} · pedido a las {shortTime(new Date(request.createdAt), town.config.timeZone)}
        </p>
        {request.notes ? <p className="text-sm">“{request.notes}”</p> : null}
      </Card>
    </LiveRefresh>
  )
}

function Searching({ request, town }: { request: PassengerRideRequest; town: Town }) {
  return (
    <>
      <Card className="flex flex-col gap-3">
        <Badge tone="accent" live>
          Buscando
        </Badge>
        <p className="font-semibold">Les avisamos a los conductores de {town.name}.</p>
        <p className="text-sm">
          Cuando uno lo acepte vas a ver acá su nombre, su auto y cómo contactarlo. Si nadie lo toma antes de las{' '}
          {shortTime(new Date(request.expiresAt), town.config.timeZone)}, el pedido vence.
        </p>
        <NotificationToggle label="Avisarme cuando lo acepten" enabled="Te avisamos cuando lo acepten, aunque estés en otra app." />
      </Card>
      <CancelRequest requestId={request.id} label="Cancelar pedido" hint="Los conductores dejan de verlo." />
      <p className="text-sm text-muted">
        ¿Tenés apuro?{' '}
        <Link href={`/${town.slug}`} transitionTypes={NAV_BACK} className="font-semibold text-accent-ink underline">
          Llamá a quien está de guardia
        </Link>
        .
      </p>
    </>
  )
}

function Accepted({ request, town }: { request: PassengerRideRequest; town: Town }) {
  const driver = request.driver
  return (
    <>
      <Card className="flex flex-col gap-4">
        {driver ? (
          <>
            <div className="flex items-center gap-4">
              <DriverAvatar name={driver.name} photoPath={driver.photoPath} size="small" />
              <div className="flex min-w-0 flex-col gap-1">
                <Badge tone="positive" dot size="xs" className="self-start">
                  Aceptado
                </Badge>
                <p className="text-lg font-semibold">
                  <Link href={`/${town.slug}/conductores/${driver.slug}`} transitionTypes={NAV_FORWARD}>
                    {driver.name}
                  </Link>
                </p>
                {driver.vehicle ? <p className="text-sm text-muted">{driver.vehicle}</p> : null}
              </div>
            </div>
            <p className="text-sm">
              Te va a escribir por WhatsApp para coordinar. Si preferís, escribile o llamá vos ahora.
            </p>
            <ContactButtons
              name={driver.name}
              phone={driver.phone}
              whatsapp={driver.whatsapp}
              message={passengerToDriverMessage({ driverName: driver.name, origin: request.origin, destination: request.destination, appName: APP_NAME })}
            />
          </>
        ) : (
          <p className="text-sm">Un conductor aceptó tu pedido y te va a escribir por WhatsApp para coordinar.</p>
        )}
      </Card>
      <CancelRequest
        requestId={request.id}
        label="Ya no lo necesito"
        hint={driver ? `Avisale a ${firstName(driver.name)} por WhatsApp que cancelaste.` : 'Avisale al conductor que cancelaste.'}
      />
    </>
  )
}

function Finished({ town, expired }: { town: Town; expired: boolean }) {
  return (
    <>
      <p className="text-sm text-muted">
        {expired
          ? `Pasaron ${RIDE_REQUEST_WAIT_MINUTES} minutos y ningún conductor lo aceptó. Probá de nuevo o llamá a quien está de guardia.`
          : 'Los conductores ya no lo ven.'}
      </p>
      <div className="flex flex-col gap-2 @md:flex-row">
        <ButtonLink href={`/${town.slug}/pedir`} transitionTypes={NAV_BACK} icon="car" className="@md:flex-1">
          {expired ? 'Pedir de nuevo' : 'Pedir otro remis'}
        </ButtonLink>
        <ButtonLink href={`/${town.slug}`} transitionTypes={NAV_BACK} variant="secondary" className="@md:flex-1">
          Ver quién está de guardia
        </ButtonLink>
      </div>
    </>
  )
}
