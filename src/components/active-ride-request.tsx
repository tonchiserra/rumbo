'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getRideRequestStatus, type RideRequestStatusSummary } from '@/app/[town]/pedir/actions'
import { Icon } from '@/components/icon'
import { useBroadcastChanges, useDueAt } from '@/components/live-refresh'
import { NAV_FORWARD } from '@/components/page-transition'
import { cardStyles } from '@/components/ui/card'
import { IconButton } from '@/components/ui/icon-button'
import { IconTile } from '@/components/ui/icon-tile'
import { Spinner } from '@/components/ui/spinner'
import { STATE_LAYER } from '@/components/ui/state-layer'
import {
  forgetRideRequest,
  parseStoredRideRequest,
  readStoredRideRequest,
  subscribeToStoredRideRequest,
  type StoredRideRequest,
} from '@/lib/browser/active-ride-request'
import { notify } from '@/lib/browser/notifications'
import { rideRequestTopic, type RideRequestState } from '@/lib/domain/ride-requests'

/** Set on <html> while the popup shows: AppShell leaves room for it at the end of the page. */
const HTML_FLAG = 'activeRideRequest'

/**
 * A small popup, on every screen, while this device waits for a driver (spec "Ride requests"): it
 * says how the search is going and opens the request. It reads the request kept on the device
 * (src/lib/browser/active-ride-request.ts), so pages stay cached and visitors without a request pay
 * nothing. It hides on the request's own page, which shows all of it.
 */
export function ActiveRideRequest() {
  const raw = useSyncExternalStore(subscribeToStoredRideRequest, readStoredRideRequest, () => null)
  const pathname = usePathname()
  const request = parseStoredRideRequest(raw)
  if (!request) return null
  const href = `/${request.town}/pedir/${request.id}`
  if (pathname === href) return null
  return <Popup key={request.id} request={request} href={href} />
}

const CONTENT: Record<Exclude<RideRequestState, 'cancelled'>, (status: RideRequestStatusSummary | null) => { title: string; detail: string }> = {
  searching: (status) => ({ title: 'Buscando conductor…', detail: status ? `Tu pedido a ${status.destination}` : 'Tu pedido' }),
  accepted: (status) => ({
    title: status?.driverName ? `¡${status.driverName} aceptó tu pedido!` : '¡Aceptaron tu pedido!',
    detail: 'Tocá para ver su contacto',
  }),
  expired: () => ({ title: 'Nadie tomó tu pedido', detail: 'Tocá para pedir de nuevo' }),
}

function Popup({ request, href }: { request: StoredRideRequest; href: string }) {
  const [status, setStatus] = useState<RideRequestStatusSummary | null>(null)
  const previous = useRef<RideRequestState | null>(null)

  async function load() {
    try {
      const next = await getRideRequestStatus(request.id)
      // Not theirs anymore (cancelled, another account on this device, signed out): no popup.
      if (!next || next.state === 'cancelled') forgetRideRequest(request.id)
      else setStatus(next)
    } catch {
      // Offline or the server failed: keep what is shown, the next event or retry asks again.
    }
  }

  useBroadcastChanges({ topic: rideRequestTopic(request.id), onChange: () => void load() })
  useDueAt(status?.state === 'searching' ? status.expiresAt : status ? null : request.expiresAt, () => void load())

  const state: Exclude<RideRequestState, 'cancelled'> = status && status.state !== 'cancelled' ? status.state : 'searching'

  // Tell the passenger when the search ends while they are elsewhere: vibration and, with Rumbo in
  // the background, a system notification. Only changes seen while mounted count.
  useEffect(() => {
    if (!status) return
    const before = previous.current
    previous.current = status.state
    if (before !== 'searching' || status.state === 'searching' || status.state === 'cancelled') return
    const { title } = CONTENT[status.state](status)
    void notify({
      title,
      body: status.state === 'accepted' ? 'Abrí Rumbo para escribirle o llamar.' : 'Probá de nuevo o llamá a quien está de guardia.',
      url: href,
      tag: `ride-request-${request.id}`,
    })
  }, [status, href, request.id])

  useEffect(() => {
    document.documentElement.dataset[HTML_FLAG] = ''
    return () => {
      delete document.documentElement.dataset[HTML_FLAG]
    }
  }, [])

  const { title, detail } = CONTENT[state](status)
  return (
    <section
      aria-label="Tu pedido de remis"
      className={cardStyles({
        padding: 'none',
        className:
          'fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md items-center gap-1 p-1.5 motion-safe:animate-rise [view-transition-name:active-ride-request] lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-96',
      })}
    >
      <Link
        href={href}
        transitionTypes={NAV_FORWARD}
        className={`group flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-[1.25rem] py-1.5 pr-2 pl-1.5 before:bg-foreground ${STATE_LAYER} transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-[0.98]`}
      >
        {state === 'searching' ? (
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
            <Spinner />
          </span>
        ) : (
          <IconTile icon={state === 'accepted' ? 'circleCheck' : 'circleWarning'} tone={state === 'accepted' ? 'accent' : 'neutral'} />
        )}
        <span aria-live="polite" className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{title}</span>
          <span className="truncate text-sm text-muted">{detail}</span>
        </span>
        <Icon name="chevronRight" className="size-5 shrink-0 text-muted transition-[translate] duration-200 ease-snappy motion-safe:group-hover:translate-x-0.5" />
      </Link>
      {state === 'searching' ? null : <IconButton icon="close" label="Cerrar el aviso del pedido" variant="ghost" onClick={() => forgetRideRequest(request.id)} />}
    </section>
  )
}
