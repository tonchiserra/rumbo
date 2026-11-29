import { describe, expect, it } from 'vitest'
import { activeDriverIds, applyChange, msUntilNextExpiry, parseRealtimeEvent, toAvailabilityMap } from './available-now'

const A = '2026-12-01T15:00:00.000Z'
const B = '2026-12-01T17:00:00.000Z'
const NOON = Date.parse('2026-12-01T14:00:00.000Z')

describe('toAvailabilityMap', () => {
  it('builds driverId → availableUntil', () => {
    expect(toAvailabilityMap([{ driverId: 'c1', availableUntil: A }])).toEqual({ c1: A })
  })
})

describe('parseRealtimeEvent', () => {
  it('an INSERT or an UPDATE is an addition with its "available_until"', () => {
    expect(parseRealtimeEvent({ eventType: 'INSERT', new: { driver_id: 'c1', available_until: A }, old: {} })).toEqual({
      type: 'add',
      driverId: 'c1',
      availableUntil: A,
    })
    expect(parseRealtimeEvent({ eventType: 'UPDATE', new: { driver_id: 'c1', available_until: B }, old: {} })).toEqual({
      type: 'add',
      driverId: 'c1',
      availableUntil: B,
    })
  })

  it('a DELETE is a removal with the id of the old row', () => {
    expect(parseRealtimeEvent({ eventType: 'DELETE', new: {}, old: { driver_id: 'c1' } })).toEqual({
      type: 'remove',
      driverId: 'c1',
    })
  })

  it('ignores incomplete or unknown events', () => {
    expect(parseRealtimeEvent({ eventType: 'DELETE', new: {}, old: {} })).toBeNull()
    expect(
      parseRealtimeEvent({ eventType: 'INSERT', new: { driver_id: 'c1', available_until: 'tomorrow' }, old: {} }),
    ).toBeNull()
    expect(parseRealtimeEvent({ eventType: 'INSERT', new: { available_until: A }, old: {} })).toBeNull()
    expect(parseRealtimeEvent({ eventType: 'TRUNCATE', new: {}, old: {} })).toBeNull()
  })
})

describe('applyChange', () => {
  it('an addition adds or replaces', () => {
    expect(applyChange({ c1: A }, { type: 'add', driverId: 'c1', availableUntil: B })).toEqual({ c1: B })
    expect(applyChange({ c1: A }, { type: 'add', driverId: 'c2', availableUntil: B })).toEqual({ c1: A, c2: B })
  })

  it('a removal takes the driver out', () => {
    expect(applyChange({ c1: A, c2: B }, { type: 'remove', driverId: 'c1' })).toEqual({ c2: B })
  })

  it('removing someone who is not there returns the same map', () => {
    const map = { c1: A }
    expect(applyChange(map, { type: 'remove', driverId: 'c9' })).toBe(map)
  })
})

describe('activeDriverIds', () => {
  it('keeps only the drivers still available at that moment', () => {
    expect(activeDriverIds({ c1: A, c2: B }, NOON)).toEqual(['c1', 'c2'])
    expect(activeDriverIds({ c1: A, c2: B }, Date.parse(A))).toEqual(['c2'])
  })
})

describe('msUntilNextExpiry', () => {
  it('returns how long until the nearest expiry', () => {
    expect(msUntilNextExpiry({ c1: A, c2: B }, NOON)).toBe(60 * 60 * 1000)
  })

  it('returns null if no future expiry is left', () => {
    expect(msUntilNextExpiry({ c1: A }, Date.parse(B))).toBeNull()
    expect(msUntilNextExpiry({}, NOON)).toBeNull()
  })
})
