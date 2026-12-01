'use client'

import { useEffect, useRef } from 'react'
import { notify, type AppNotification } from '@/lib/browser/notifications'
import type { RideRequestState } from '@/lib/domain/ride-requests'

/**
 * Tells the waiting passenger when their request stops searching: a driver accepted it, or it
 * expired. The page already changes (it refreshes live); this adds a vibration and, if allowed, a
 * system notification, for when Rumbo is in the background. Only changes seen while the page is open
 * count, so opening an old request never notifies.
 */
export function RequestAlert({ state, notifications }: { state: RideRequestState; notifications: Partial<Record<RideRequestState, AppNotification>> }) {
  const previous = useRef(state)
  useEffect(() => {
    const before = previous.current
    previous.current = state
    if (before !== 'searching' || state === 'searching') return
    const notification = notifications[state]
    if (notification) void notify(notification)
  }, [state, notifications])
  return null
}
