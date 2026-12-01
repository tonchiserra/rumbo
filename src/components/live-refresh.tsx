'use client'

import { useRouter } from 'next/navigation'
import { startTransition, useEffect, useEffectEvent, useState, type ReactNode } from 'react'
import { createBrowserSupabaseClient } from '@/lib/supabase/browser'

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting'

const OFFLINE_REFRESH_MS = 30_000
const MAX_TIMEOUT_MS = 2_147_483_647
const EXPIRY_RETRY_MS = 10_000

/**
 * Listens to a public Realtime Broadcast topic where the database only says that something changed
 * (ride requests: the id and the status, never the data) and calls `onChange`: when an event
 * arrives, once subscribed (whatever changed before), and every 30 s while the connection is down.
 */
export function useBroadcastChanges({ topic, onChange }: { topic: string; onChange: () => void }): ConnectionState {
  const [connection, setConnection] = useState<ConnectionState>('connecting')
  const changed = useEffectEvent(onChange)

  useEffect(() => {
    const supabase = createBrowserSupabaseClient()
    let interval: ReturnType<typeof setInterval> | undefined

    const channel = supabase
      .channel(topic)
      .on('broadcast', { event: 'changed' }, () => changed())
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnection('connected')
          clearInterval(interval)
          interval = undefined
          changed()
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnection('reconnecting')
          interval ??= setInterval(() => changed(), OFFLINE_REFRESH_MS)
        }
      })

    return () => {
      clearInterval(interval)
      void supabase.removeChannel(channel)
    }
  }, [topic])

  return connection
}

/**
 * Calls `onDue` once `at` (an ISO instant: a request's expiry) has passed, since time passing emits
 * no event. The phone's clock may run ahead of the server's, so it keeps calling every 10 s until
 * `at` changes or becomes null.
 */
export function useDueAt(at: string | null | undefined, onDue: () => void): void {
  const due = useEffectEvent(onDue)
  useEffect(() => {
    if (!at) return
    const wait = Date.parse(at) - Date.now()
    if (!Number.isFinite(wait) || wait > MAX_TIMEOUT_MS) return
    let interval: ReturnType<typeof setInterval> | undefined
    const timer = setTimeout(() => {
      due()
      interval = setInterval(() => due(), EXPIRY_RETRY_MS)
    }, Math.max(0, wait) + 500)
    return () => {
      clearTimeout(timer)
      clearInterval(interval)
    }
  }, [at])
}

/**
 * Keeps a server-rendered, signed-in page live: on each change (and at `refreshAt`) it refreshes the
 * route, so the page reads again through the server with the session. The browser never has the
 * session (httpOnly cookies), so it cannot read the rows itself.
 */
export function useLiveRefresh({ topic, refreshAt }: { topic: string; refreshAt?: string | null }): ConnectionState {
  const router = useRouter()
  const refresh = () => startTransition(() => router.refresh())
  const connection = useBroadcastChanges({ topic, onChange: refresh })
  useDueAt(refreshAt, refresh)
  return connection
}

/** useLiveRefresh around a part of a page. `data-connection` is for the E2E tests. */
export function LiveRefresh({
  topic,
  refreshAt,
  className,
  children,
}: {
  topic: string
  /** ISO instant at which the page changes by itself (a request expires). */
  refreshAt?: string | null
  className?: string
  children: ReactNode
}) {
  const connection = useLiveRefresh({ topic, refreshAt })
  return (
    <div data-connection={connection} className={className}>
      {children}
      {connection === 'reconnecting' ? (
        <p role="status" className="text-sm text-muted">
          Reconectando…
        </p>
      ) : null}
    </div>
  )
}
