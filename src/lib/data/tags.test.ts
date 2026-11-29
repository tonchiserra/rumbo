import { describe, expect, it } from 'vitest'
import { tags } from './tags'

// Plans 3 and 4 invalidate these same tags from Server Actions: renaming one here is a contract change.
describe('tags', () => {
  it('builds the tags per town and per entity', () => {
    expect(tags.towns()).toBe('towns')
    expect(tags.services()).toBe('services')
    expect(tags.drivers('town-1')).toBe('drivers:town-1')
    expect(tags.driver('driver-1')).toBe('driver:driver-1')
    expect(tags.dutyShifts('town-1')).toBe('duty-shifts:town-1')
    expect(tags.fares('town-1')).toBe('fares:town-1')
    expect(tags.sharedRides('town-1')).toBe('shared-rides:town-1')
    expect(tags.availabilities('town-1')).toBe('availabilities:town-1')
  })
})
