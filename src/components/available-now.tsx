'use client'

import Link from 'next/link'
import { startTransition, useEffect, useMemo, useState, ViewTransition } from 'react'
import { ContactIconButtons } from '@/components/contact-buttons'
import { DriverAvatar } from '@/components/driver-avatar'
import { cardStyles } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { NAV_FORWARD } from '@/components/page-transition'
import { APP_NAME } from '@/lib/config/app'
import { toAvailability } from '@/lib/data/mappers'
import type { Availability, DriverSummary } from '@/lib/data/types'
import {
  activeDriverIds,
  applyChange,
  msUntilNextExpiry,
  parseRealtimeEvent,
  toAvailabilityMap,
  type AvailabilityMap,
} from '@/lib/domain/available-now'
import { contactMessage } from '@/lib/domain/contact'
import { shortTime } from '@/lib/domain/format'
import { createBrowserSupabaseClient } from '@/lib/supabase/browser'

type ConnectionState = 'connecting' | 'connected' | 'reconnecting'

const OFFLINE_REFRESH_MS = 30_000
const MAX_TIMEOUT_MS = 2_147_483_647

type Props = {
  townId: string
  townSlug: string
  timeZone: string
  /** Visible drivers of the town: to show whoever marks themselves available after the render. */
  drivers: DriverSummary[]
  initial: Availability[]
}

/**
 * "Disponibles ahora" (spec 5, realtime): the drivers who marked themselves available, as compact rows
 * with WhatsApp and call as icons (the driver on duty, above, has the big buttons). Rows rise in and
 * fade out as drivers come and go.
 */
export function AvailableNow({ townId, townSlug, timeZone, drivers, initial }: Props) {
  const [map, setMap] = useState<AvailabilityMap>(() => toAvailabilityMap(initial))
  // null until the first tick: the time cannot be read during render.
  const [now, setNow] = useState<number | null>(null)
  const [connection, setConnection] = useState<ConnectionState>('connecting')
  const byId = useMemo(() => new Map(drivers.map((driver) => [driver.id, driver])), [drivers])

  // Realtime (spec, section 5). Changes go through startTransition so additions and removals animate.
  useEffect(() => {
    const supabase = createBrowserSupabaseClient()
    let interval: ReturnType<typeof setInterval> | undefined

    async function refresh() {
      const { data, error } = await supabase
        .from('availabilities')
        .select('driver_id, available_until')
        .eq('town_id', townId)
        .gt('available_until', new Date().toISOString())
      if (error || !data) return
      startTransition(() => setMap(toAvailabilityMap(data.map(toAvailability))))
    }

    const channel = supabase
      .channel(`availabilities:${townId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'availabilities', filter: `town_id=eq.${townId}` },
        (event) => {
          const change = parseRealtimeEvent(event)
          if (change) startTransition(() => setMap((current) => applyChange(current, change)))
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnection('connected')
          clearInterval(interval)
          interval = undefined
          // Covers whatever changed between the server render (or the outage) and the subscription.
          void refresh()
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnection('reconnecting')
          interval ??= setInterval(() => void refresh(), OFFLINE_REFRESH_MS)
        }
      })

    return () => {
      clearInterval(interval)
      void supabase.removeChannel(channel)
    }
  }, [townId])

  // Expiring over time does not emit events: a timer is scheduled for the next "available until".
  useEffect(() => {
    const wait = now === null ? 0 : msUntilNextExpiry(map, Date.now())
    if (wait === null) return
    const timer = setTimeout(() => startTransition(() => setNow(Date.now())), Math.min(wait + 50, MAX_TIMEOUT_MS))
    return () => clearTimeout(timer)
  }, [map, now])

  const ids = now === null ? Object.keys(map) : activeDriverIds(map, now)
  const visible = ids
    .flatMap((id) => {
      const driver = byId.get(id)
      const availableUntil = map[id]
      return driver && availableUntil ? [{ driver, availableUntil }] : []
    })
    .sort((a, b) => a.driver.name.localeCompare(b.driver.name, 'es'))

  return (
    <section aria-labelledby="available-now-title" data-connection={connection} className="@container flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="available-now-title" className="text-xl font-semibold">
          Disponibles ahora
        </h2>
        {connection === 'reconnecting' ? (
          <p role="status" className="text-sm text-muted">
            Reconectando…
          </p>
        ) : null}
      </div>

      {visible.length === 0 ? (
        <EmptyState title="Nadie se marcó disponible por ahora">Probá con quien está de guardia.</EmptyState>
      ) : (
        <ul aria-live="polite" className={cardStyles({ padding: 'none', className: 'flex flex-col divide-y divide-line' })}>
          {visible.map(({ driver, availableUntil }) => (
            <ViewTransition key={driver.id} enter="appear" exit="disappear">
              <li className="flex items-center gap-3 px-4 py-3">
                <DriverAvatar name={driver.name} photoPath={driver.photoPath} size="compact" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    <Link href={`/${townSlug}/conductores/${driver.slug}`} transitionTypes={NAV_FORWARD}>
                      {driver.name}
                    </Link>
                  </p>
                  <p className="text-sm font-medium text-green-800 dark:text-green-400">
                    {/* "Disponibles ahora" is the heading: the row only says until when. */}
                    Hasta las {shortTime(new Date(availableUntil), timeZone)}
                  </p>
                  {driver.vehicle ? <p className="truncate text-sm text-muted">{driver.vehicle}</p> : null}
                </div>
                <ContactIconButtons
                  name={driver.name}
                  phone={driver.phone}
                  whatsapp={driver.whatsapp}
                  message={contactMessage({ driverName: driver.name, appName: APP_NAME })}
                />
              </li>
            </ViewTransition>
          ))}
        </ul>
      )}
    </section>
  )
}
