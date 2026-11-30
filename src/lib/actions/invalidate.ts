import { updateTag } from 'next/cache'
import { tags } from '@/lib/data/tags'

// Only from Server Actions: updateTag expires the tag right away, so the action's own
// re-render already reads fresh data (read-your-own-writes). Each mutation invalidates
// only what it changes (spec, section 5).

/** Name, photo, phones, vehicle or services: the profile, the directory and the duty shifts (they show name, phone and photo). */
export function invalidateProfile(townId: string, driverId: string): void {
  updateTag(tags.driver(driverId))
  updateTag(tags.drivers(townId))
  updateTag(tags.dutyShifts(townId))
}

/** Visibility or status changed: RLS changes what anon sees in every table of the town. */
export function invalidateVisibility(townId: string, driverId: string): void {
  invalidateProfile(townId, driverId)
  updateTag(tags.fares(townId))
  updateTag(tags.sharedRides(townId))
  updateTag(tags.availabilities(townId))
}

export function invalidateAvailability(townId: string): void {
  updateTag(tags.availabilities(townId))
}

export function invalidateFares(townId: string): void {
  updateTag(tags.fares(townId))
}

export function invalidateSharedRides(townId: string): void {
  updateTag(tags.sharedRides(townId))
}

export function invalidateCarpools(townId: string): void {
  updateTag(tags.carpools(townId))
}

export function invalidateDutyShifts(townId: string): void {
  updateTag(tags.dutyShifts(townId))
}

export function invalidateCatalogs(): void {
  updateTag(tags.towns())
  updateTag(tags.services())
}
