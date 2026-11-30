import { describe, expect, it } from 'vitest'
import { driversText, filterByService, serviceFromSearch, servicesWithDrivers } from './directory'

const SERVICES = [
  { slug: 'aeropuerto', name: 'Aeropuerto' },
  { slug: 'mascotas', name: 'Acepta mascotas' },
  { slug: 'accesible', name: 'Accesible' },
]
const DRIVERS = [
  { name: 'Ana', services: [{ slug: 'aeropuerto' }] },
  { name: 'Bruno', services: [{ slug: 'aeropuerto' }, { slug: 'mascotas' }] },
  { name: 'Carla', services: [] },
]

describe('serviceFromSearch', () => {
  it('accepts a service that exists', () => {
    expect(serviceFromSearch('mascotas', SERVICES)).toBe('mascotas')
  })

  it('discards missing, repeated or unknown values', () => {
    expect(serviceFromSearch(undefined, SERVICES)).toBeNull()
    expect(serviceFromSearch(['mascotas', 'aeropuerto'], SERVICES)).toBeNull()
    expect(serviceFromSearch('inventado', SERVICES)).toBeNull()
  })
})

describe('filterByService', () => {
  it('without a service returns everyone', () => {
    expect(filterByService(DRIVERS, null)).toHaveLength(3)
  })

  it('keeps only the drivers who offer the service', () => {
    expect(filterByService(DRIVERS, 'mascotas').map((d) => d.name)).toEqual(['Bruno'])
  })
})

describe('servicesWithDrivers', () => {
  it('offers only the services that at least one driver has, in the same order', () => {
    expect(servicesWithDrivers(SERVICES, DRIVERS).map((s) => s.slug)).toEqual(['aeropuerto', 'mascotas'])
  })
})

describe('driversText', () => {
  it('uses the singular only for one', () => {
    expect(driversText(0)).toBe('0 conductores')
    expect(driversText(1)).toBe('1 conductor')
    expect(driversText(9)).toBe('9 conductores')
  })
})
