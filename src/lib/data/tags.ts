/**
 * Cache tags (spec, section 5). Reads declare them with cacheTag, and the Server Actions
 * of plans 3 and 4 invalidate them with updateTag / revalidateTag(tag, 'max').
 * Town-scoped tags use the id (uuid), not the slug.
 */
export const tags = {
  towns: () => 'towns',
  services: () => 'services',
  drivers: (townId: string) => `drivers:${townId}`,
  driver: (driverId: string) => `driver:${driverId}`,
  dutyShifts: (townId: string) => `duty-shifts:${townId}`,
  fares: (townId: string) => `fares:${townId}`,
  sharedRides: (townId: string) => `shared-rides:${townId}`,
  availabilities: (townId: string) => `availabilities:${townId}`,
  ratings: (townId: string) => `ratings:${townId}`,
  busSchedules: () => 'bus-schedules',
  carpools: (townId: string) => `carpools:${townId}`,
  holidays: () => 'holidays',
} as const
