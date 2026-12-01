import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ContactButtons } from '@/components/contact-buttons'
import { NotificationToggle } from '@/components/notification-toggle'
import { RideRequestRoute } from '@/components/ride-request-route'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Section } from '@/components/ui/section'
import { Skeleton } from '@/components/ui/skeleton'
import { canBeAvailable, requireDriver } from '@/lib/auth/driver'
import { APP_NAME } from '@/lib/config/app'
import { getSessionOpenRideRequests, listAcceptedRideRequests, type AcceptedRideRequest } from '@/lib/data/ride-requests'
import { shortTime } from '@/lib/domain/format'
import { formatPhone } from '@/lib/domain/phone'
import { driverToPassengerMessage, passengersText } from '@/lib/domain/ride-requests'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { serverNow } from '@/lib/time'
import { OpenRequestList } from './open-request-list'

export const metadata: Metadata = { title: 'Pedidos' }

/** Accepted requests stay listed for the rest of the shift, with the passenger's contact. */
const ACCEPTED_WINDOW_MS = 12 * 3_600_000

export default function PanelRideRequestsPage() {
  return (
    <div className="flex flex-col gap-6 py-4 @2xl:max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight">Pedidos de viaje</h1>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <RideRequests />
      </Suspense>
    </div>
  )
}

/**
 * The open requests of the driver's town and the ones they accepted (spec "Ride requests"). The panel
 * layout keeps it live (RideRequestAlerts listens to the town and refreshes the route).
 */
async function RideRequests() {
  const { driver } = await requireDriver('/panel/pedidos')
  if (!canBeAvailable(driver)) {
    return (
      <EmptyState title="Todavía no podés tomar pedidos" icon="bell">
        Vas a poder cuando tu perfil esté publicado en el sitio.
      </EmptyState>
    )
  }

  const now = await serverNow()
  const supabase = await createServerSupabaseClient()
  const [open, accepted] = await Promise.all([
    getSessionOpenRideRequests(),
    listAcceptedRideRequests(supabase, { driverId: driver.id, since: new Date(now.getTime() - ACCEPTED_WINDOW_MS) }),
  ])
  const { timeZone } = driver.town.config

  return (
    <>
      <p className="text-sm text-muted">
        Cuando alguien de {driver.town.name} pide un remis, el pedido aparece acá. El primero que lo acepta se lo lleva y recibe el
        WhatsApp del pasajero.
      </p>
      <NotificationToggle
        label="Avisarme de pedidos nuevos"
        enabled="Te avisamos de cada pedido nuevo mientras Rumbo esté abierto, aunque estés en otra app."
      />

      <Section id="open-requests" title="Abiertos">
        <OpenRequestList requests={open} townName={driver.town.name} timeZone={timeZone} />
      </Section>

      {accepted.length > 0 ? (
        <Section id="accepted-requests" title="Aceptados por vos">
          <ul className="flex flex-col gap-3">
            {accepted.map((request) => (
              <li key={request.id}>
                <AcceptedRequestCard request={request} driverName={driver.name} timeZone={timeZone} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  )
}

function AcceptedRequestCard({ request, driverName, timeZone }: { request: AcceptedRideRequest; driverName: string; timeZone: string }) {
  const cancelled = request.status === 'cancelled'
  const contact = request.contact
  const titleId = `accepted-${request.id}`
  return (
    <Card as="article" aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        {cancelled ? (
          <Badge tone="warning" dot>
            El pasajero canceló
          </Badge>
        ) : (
          <Badge tone="positive" dot>
            Aceptado
          </Badge>
        )}
        <p className="text-sm text-muted">a las {shortTime(new Date(request.acceptedAt), timeZone)}</p>
      </div>
      <h3 id={titleId} className="text-lg font-semibold">
        {contact ? contact.name : 'Pasajero'}
        <span className="sr-only">
          , de {request.origin} a {request.destination}
        </span>
      </h3>
      <RideRequestRoute origin={request.origin} destination={request.destination} />
      <p className="text-sm text-muted">
        {passengersText(request.passengers)}
        {contact ? ` · ${formatPhone(contact.phone)}` : null}
      </p>
      {request.notes ? <p className="text-sm">“{request.notes}”</p> : null}
      {contact && !cancelled ? (
        <ContactButtons
          name={contact.name}
          phone={contact.phone}
          whatsapp={contact.phone}
          message={driverToPassengerMessage({
            passengerName: contact.name,
            driverName,
            origin: request.origin,
            destination: request.destination,
            appName: APP_NAME,
          })}
        />
      ) : null}
    </Card>
  )
}
