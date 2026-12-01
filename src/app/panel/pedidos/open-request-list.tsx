'use client'

import { useActionState, useState, ViewTransition } from 'react'
import { RideRequestRoute } from '@/components/ride-request-route'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cardStyles } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Notice } from '@/components/ui/notice'
import type { OpenRideRequest } from '@/lib/data/ride-requests'
import { shortTime } from '@/lib/domain/format'
import { passengersText } from '@/lib/domain/ride-requests'
import { acceptRideRequest } from './actions'

/**
 * The open requests of the town, live (the panel refreshes when one arrives, is taken or expires):
 * new ones rise in and taken ones fade out. One action for the whole list, so the reason a request
 * could not be taken ("Otro conductor lo tomó antes") stays on screen after its card leaves.
 */
export function OpenRequestList({ requests, townName, timeZone }: { requests: OpenRideRequest[]; townName: string; timeZone: string }) {
  const [result, accept, pending] = useActionState(acceptRideRequest, null)
  const [submitted, setSubmitted] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-3">
      {result && !result.ok ? <Notice tone="warning">{result.error.message}</Notice> : null}
      {requests.length === 0 ? (
        <EmptyState title="No hay pedidos ahora" icon="bell">
          Cuando alguien de {townName} pida un remis, aparece acá al instante.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {requests.map((request) => {
            const busy = pending && submitted === request.id
            return (
              <ViewTransition key={request.id} enter="appear" exit="disappear">
                <li>
                  <article aria-labelledby={`request-${request.id}`} className={cardStyles({ className: 'flex flex-col gap-4' })}>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="accent" live>
                        Nuevo
                      </Badge>
                      <p className="text-sm text-muted">
                        {shortTime(new Date(request.createdAt), timeZone)} · vence {shortTime(new Date(request.expiresAt), timeZone)}
                      </p>
                    </div>
                    <h3 id={`request-${request.id}`} className="sr-only">
                      Pedido de {request.origin} a {request.destination}
                    </h3>
                    <RideRequestRoute origin={request.origin} destination={request.destination} />
                    <p className="text-sm text-muted">{passengersText(request.passengers)}</p>
                    {request.notes ? <p className="text-sm">“{request.notes}”</p> : null}
                    <form action={accept} onSubmit={() => setSubmitted(request.id)}>
                      <input type="hidden" name="requestId" value={request.id} />
                      <Button type="submit" size="lg" icon="check" fullWidth loading={busy} disabled={pending}>
                        {busy ? 'Aceptando…' : 'Aceptar viaje'}
                      </Button>
                    </form>
                  </article>
                </li>
              </ViewTransition>
            )
          })}
        </ul>
      )}
    </div>
  )
}
