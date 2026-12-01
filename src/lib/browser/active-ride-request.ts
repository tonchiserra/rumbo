/**
 * The ride request this device is waiting on, so a small popup can follow it on every screen (spec
 * "Ride requests"). It lives in localStorage, never in a cookie: public pages stay cached and never
 * read the session, and visitors without a request cost nothing. Only the id, the town and the
 * expiry are kept; the popup asks the server (with the session) for the rest.
 *
 * The request's own page writes it while searching and clears it once the passenger has seen the
 * outcome; the popup clears it when the server no longer has it (cancelled, another account, signed out).
 */
export type StoredRideRequest = { id: string; town: string; expiresAt: string }

export const ACTIVE_RIDE_REQUEST_KEY = 'rumbo-ride-request'

/** Fired on this tab when the record changes (`storage` only reaches the other tabs). */
const CHANGE_EVENT = 'rumbo-ride-request-change'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Anything that is not a well-formed record (or nothing) means "no request". */
export function parseStoredRideRequest(raw: string | null): StoredRideRequest | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return null
    const { id, town, expiresAt } = value as Record<string, unknown>
    if (typeof id !== 'string' || !UUID.test(id)) return null
    if (typeof town !== 'string' || !SLUG.test(town)) return null
    if (typeof expiresAt !== 'string' || Number.isNaN(Date.parse(expiresAt))) return null
    return { id, town, expiresAt }
  } catch {
    return null
  }
}

/** The raw record, for useSyncExternalStore (a string, so the snapshot is stable). */
export function readStoredRideRequest(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_RIDE_REQUEST_KEY)
  } catch {
    return null
  }
}

export function subscribeToStoredRideRequest(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === ACTIVE_RIDE_REQUEST_KEY || event.key === null) onChange()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

function write(value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(ACTIVE_RIDE_REQUEST_KEY)
    else window.localStorage.setItem(ACTIVE_RIDE_REQUEST_KEY, value)
  } catch {
    // Private mode without storage: there is just no popup on the other screens.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function rememberRideRequest(request: StoredRideRequest): void {
  const value = JSON.stringify(request)
  if (readStoredRideRequest() !== value) write(value)
}

/** Clears the record, only if it is still about that request (a newer one is kept). */
export function forgetRideRequest(id: string): void {
  if (parseStoredRideRequest(readStoredRideRequest())?.id === id) write(null)
}
