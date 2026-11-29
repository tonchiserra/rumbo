import { beforeEach, describe, expect, it, vi } from 'vitest'

const { updateTag } = vi.hoisted(() => ({ updateTag: vi.fn() }))
vi.mock('next/cache', () => ({ updateTag }))

import {
  invalidateAvailability,
  invalidateCatalogs,
  invalidateDutyShifts,
  invalidateFares,
  invalidateProfile,
  invalidateSharedRides,
  invalidateVisibility,
} from './invalidate'

const invalidated = () => updateTag.mock.calls.map(([tag]) => tag as string).sort()

beforeEach(() => {
  updateTag.mockClear()
})

// Plans 3 and 4 rely on these exact sets (contract, section 4).
describe('invalidate', () => {
  it('profile: driver, drivers and duty shifts', () => {
    invalidateProfile('t1', 'd1')
    expect(invalidated()).toEqual(['driver:d1', 'drivers:t1', 'duty-shifts:t1'])
  })

  it('visibility: everything RLS filters by visibility', () => {
    invalidateVisibility('t1', 'd1')
    expect(invalidated()).toEqual([
      'availabilities:t1',
      'driver:d1',
      'drivers:t1',
      'duty-shifts:t1',
      'fares:t1',
      'shared-rides:t1',
    ])
  })

  it.each([
    ['availability', invalidateAvailability, 'availabilities:t1'],
    ['fares', invalidateFares, 'fares:t1'],
    ['shared rides', invalidateSharedRides, 'shared-rides:t1'],
    ['duty shifts', invalidateDutyShifts, 'duty-shifts:t1'],
  ] as const)('%s invalidates only its tag', (_name, invalidate, tag) => {
    invalidate('t1')
    expect(invalidated()).toEqual([tag])
  })

  it('catalogs: towns and services', () => {
    invalidateCatalogs()
    expect(invalidated()).toEqual(['services', 'towns'])
  })
})
