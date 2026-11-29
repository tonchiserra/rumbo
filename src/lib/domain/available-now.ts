import { isAvailable } from './availability'

/** driverId → availableUntil (ISO). State of "Disponibles ahora" in the browser. */
export type AvailabilityMap = Readonly<Record<string, string>>

export type AvailabilityChange =
  | { type: 'add'; driverId: string; availableUntil: string }
  | { type: 'remove'; driverId: string }

/** What we use from a Realtime postgres_changes event. */
export type RealtimeEvent = { eventType: string; new: Record<string, unknown>; old: Record<string, unknown> }

export function toAvailabilityMap(
  availabilities: readonly { driverId: string; availableUntil: string }[],
): AvailabilityMap {
  return Object.fromEntries(availabilities.map((a) => [a.driverId, a.availableUntil]))
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

export function parseRealtimeEvent(event: RealtimeEvent): AvailabilityChange | null {
  if (event.eventType === 'DELETE') {
    const driverId = nonEmptyString(event.old.driver_id)
    return driverId ? { type: 'remove', driverId } : null
  }
  if (event.eventType === 'INSERT' || event.eventType === 'UPDATE') {
    const driverId = nonEmptyString(event.new.driver_id)
    const availableUntil = nonEmptyString(event.new.available_until)
    if (!driverId || !availableUntil || !Number.isFinite(Date.parse(availableUntil))) return null
    return { type: 'add', driverId, availableUntil }
  }
  return null
}

export function applyChange(map: AvailabilityMap, change: AvailabilityChange): AvailabilityMap {
  if (change.type === 'add') return { ...map, [change.driverId]: change.availableUntil }
  if (!(change.driverId in map)) return map
  return Object.fromEntries(Object.entries(map).filter(([driverId]) => driverId !== change.driverId))
}

export function activeDriverIds(map: AvailabilityMap, nowMs: number): string[] {
  const now = new Date(nowMs)
  return Object.entries(map)
    .filter(([, availableUntil]) => isAvailable(availableUntil, now))
    .map(([driverId]) => driverId)
}

/** Milliseconds until the next future expiry, or null if none is left. */
export function msUntilNextExpiry(map: AvailabilityMap, nowMs: number): number | null {
  const future = Object.values(map)
    .map((availableUntil) => Date.parse(availableUntil))
    .filter((instant) => Number.isFinite(instant) && instant > nowMs)
  return future.length > 0 ? Math.min(...future) - nowMs : null
}
