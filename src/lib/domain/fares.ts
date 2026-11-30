export const STALE_FARE_DAYS = 60
const DAY_MS = 86_400_000

export function fareAge(updatedAt: Date | string, now: Date): { days: number; stale: boolean } {
  const instant = typeof updatedAt === 'string' ? Date.parse(updatedAt) : updatedAt.getTime()
  if (!Number.isFinite(instant)) throw new Error('Invalid update date')
  const days = Math.max(0, Math.floor((now.getTime() - instant) / DAY_MS))
  return { days, stale: days > STALE_FARE_DAYS }
}

export type Fare = {
  destinationId: string
  /** null = base fare of the town. */
  driverId: string | null
  price: number
  updatedAt: string
}

export type DestinationFare = {
  destinationId: string
  fare: Fare | null
  /** true when the base fare is shown because the driver did not set their own. */
  isReference: boolean
}

/** For each destination, the driver's fare or, if there is none, the town's base fare (spec 8.3). */
export function resolveFares(
  destinationIds: readonly string[],
  own: readonly Fare[],
  base: readonly Fare[],
): DestinationFare[] {
  const ownByDestination = new Map(own.map((f) => [f.destinationId, f]))
  const baseByDestination = new Map(base.filter((f) => f.driverId === null).map((f) => [f.destinationId, f]))
  return destinationIds.map((destinationId) => {
    const ownFare = ownByDestination.get(destinationId)
    if (ownFare) return { destinationId, fare: ownFare, isReference: false }
    const reference = baseByDestination.get(destinationId)
    return { destinationId, fare: reference ?? null, isReference: reference !== undefined }
  })
}

export type BaseFare = { destinationId: string; name: string; price: number }

/** The town's base fare of each destination that has one, in the destinations' order (the home page summary). */
export function baseFares(destinations: readonly { id: string; name: string }[], fares: readonly Fare[]): BaseFare[] {
  const prices = new Map(fares.filter((fare) => fare.driverId === null).map((fare) => [fare.destinationId, fare.price]))
  return destinations.flatMap((destination) => {
    const price = prices.get(destination.id)
    return price === undefined ? [] : [{ destinationId: destination.id, name: destination.name, price }]
  })
}
