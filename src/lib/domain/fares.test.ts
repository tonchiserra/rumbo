import { describe, expect, it } from 'vitest'
import { baseFares, fareAge, resolveFares, type Fare } from './fares'

describe('fareAge', () => {
  const now = new Date('2026-11-29T12:00:00Z')

  it('a fare updated today is 0 days old', () => {
    expect(fareAge('2026-11-29T08:00:00Z', now)).toEqual({ days: 0, stale: false })
  })

  it('at 60 days it is not stale yet', () => {
    expect(fareAge('2026-09-30T12:00:00Z', now)).toEqual({ days: 60, stale: false })
  })

  it('at 61 days it is stale', () => {
    expect(fareAge('2026-09-29T12:00:00Z', now)).toEqual({ days: 61, stale: true })
  })

  it('a future date counts as 0 days', () => {
    expect(fareAge('2026-12-01T12:00:00Z', now)).toEqual({ days: 0, stale: false })
  })

  it('rejects invalid dates', () => {
    expect(() => fareAge('yesterday', now)).toThrow('Invalid update date')
  })
})

describe('resolveFares', () => {
  const base: Fare[] = [
    { destinationId: 'rosario', driverId: null, price: 45000, updatedAt: '2026-11-01T00:00:00Z' },
    { destinationId: 'aeropuerto', driverId: null, price: 55000, updatedAt: '2026-11-01T00:00:00Z' },
  ]
  const own: Fare[] = [{ destinationId: 'rosario', driverId: 'ana', price: 48000, updatedAt: '2026-11-20T00:00:00Z' }]

  it('uses the own fare, otherwise the base one marked as reference, otherwise none', () => {
    expect(resolveFares(['rosario', 'aeropuerto', 'canada'], own, base)).toEqual([
      { destinationId: 'rosario', fare: own[0], isReference: false },
      { destinationId: 'aeropuerto', fare: base[1], isReference: true },
      { destinationId: 'canada', fare: null, isReference: false },
    ])
  })

  it('ignores rows that have a driver as base fares', () => {
    const wrongBase: Fare[] = [{ destinationId: 'rosario', driverId: 'beto', price: 1, updatedAt: '2026-11-01T00:00:00Z' }]
    expect(resolveFares(['rosario'], [], wrongBase)).toEqual([{ destinationId: 'rosario', fare: null, isReference: false }])
  })
})

describe('baseFares', () => {
  it("lists the base fares in the destinations' order, skipping drivers' fares and destinations without one", () => {
    const destinations = [
      { id: 'pueblo', name: 'Dentro del pueblo' },
      { id: 'rosario', name: 'Rosario' },
      { id: 'canada', name: 'Cañada de Gómez' },
    ]
    const fares: Fare[] = [
      { destinationId: 'rosario', driverId: 'ana', price: 48000, updatedAt: '2026-11-20T00:00:00Z' },
      { destinationId: 'rosario', driverId: null, price: 45000, updatedAt: '2026-11-01T00:00:00Z' },
      { destinationId: 'pueblo', driverId: null, price: 3000, updatedAt: '2026-11-01T00:00:00Z' },
    ]
    expect(baseFares(destinations, fares)).toEqual([
      { destinationId: 'pueblo', name: 'Dentro del pueblo', price: 3000 },
      { destinationId: 'rosario', name: 'Rosario', price: 45000 },
    ])
  })
})
