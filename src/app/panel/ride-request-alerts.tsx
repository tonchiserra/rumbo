'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icon'
import { useLiveRefresh } from '@/components/live-refresh'
import { ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { IconButton } from '@/components/ui/icon-button'
import { notify } from '@/lib/browser/notifications'
import { townRideRequestsTopic } from '@/lib/domain/ride-requests'

export type AlertRequest = { id: string; origin: string; destination: string; expiresAt: string }

const REQUESTS_PATH = '/panel/pedidos'

/**
 * Lives in the panel layout for drivers who can take requests: it keeps every panel page live on the
 * town's topic (one subscription, the requests page included), vibrates and, with Rumbo in the
 * background, shows a system notification for each new request. On the other panel pages a banner
 * points to "Pedidos" while a request that arrived meanwhile is still open.
 */
export function RideRequestAlerts({ townId, requests }: { townId: string; requests: AlertRequest[] }) {
  const nextExpiry = requests.reduce<string | null>((soonest, request) => (!soonest || request.expiresAt < soonest ? request.expiresAt : soonest), null)
  const connection = useLiveRefresh({ topic: townRideRequestsTopic(townId), refreshAt: nextExpiry })
  const pathname = usePathname()
  // What was already open when the panel opened is not news.
  const [initial] = useState(() => new Set(requests.map((request) => request.id)))
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set())
  const notified = useRef<Set<string> | null>(null)

  useEffect(() => {
    const seen = (notified.current ??= new Set(initial))
    for (const request of requests) {
      if (seen.has(request.id)) continue
      seen.add(request.id)
      void notify({
        title: 'Nuevo pedido de viaje',
        body: `${request.origin} → ${request.destination}`,
        url: REQUESTS_PATH,
        tag: `ride-request-${request.id}`,
      })
    }
  }, [requests, initial])

  const fresh = requests.filter((request) => !initial.has(request.id) && !dismissed.has(request.id))
  const latest = fresh.at(-1)
  const showBanner = latest !== undefined && pathname !== REQUESTS_PATH
  const dismiss = () => setDismissed((current) => new Set([...current, ...fresh.map((request) => request.id)]))

  return (
    <div data-ride-requests={connection} aria-live="polite">
      {showBanner ? (
        <Card tone="accent" padding="sm" className="mb-4 flex items-center gap-3 motion-safe:animate-rise">
          <Icon name="bell" filled className="ml-1 size-6 shrink-0 text-accent-ink" />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="font-semibold">{fresh.length === 1 ? 'Nuevo pedido' : `${fresh.length} pedidos nuevos`}</p>
            <p className="truncate text-sm">
              {latest.origin} → {latest.destination}
            </p>
          </div>
          <ButtonLink href={REQUESTS_PATH} size="sm" onClick={dismiss}>
            Ver
          </ButtonLink>
          <IconButton icon="close" label="Cerrar el aviso" variant="ghost" onClick={dismiss} />
        </Card>
      ) : null}
    </div>
  )
}
