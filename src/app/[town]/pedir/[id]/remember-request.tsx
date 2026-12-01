'use client'

import { useEffect } from 'react'
import { forgetRideRequest, rememberRideRequest } from '@/lib/browser/active-ride-request'
import type { RideRequestState } from '@/lib/domain/ride-requests'

/**
 * Keeps the request on this device while it searches, so the popup follows it on every other screen,
 * and clears it once the passenger sees how it ended here (accepted, expired or cancelled).
 */
export function RememberRequest({ id, town, expiresAt, state }: { id: string; town: string; expiresAt: string; state: RideRequestState }) {
  useEffect(() => {
    if (state === 'searching') rememberRideRequest({ id, town, expiresAt })
    else forgetRideRequest(id)
  }, [id, town, expiresAt, state])
  return null
}
