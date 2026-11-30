import { describe, expect, it } from 'vitest'
import { summarizeDriver, toAvailability, toBusTrip, toFare, toPublicDriver, toPublicDutyShift, toPublicSharedRide, toTown, type DriverRow } from './mappers'

const DRIVER_ROW: DriverRow = {
  id: 'c1',
  slug: 'ana-perez',
  name: 'Ana Pérez',
  photo_path: null,
  phone: '+5493476000101',
  whatsapp: null,
  bio: 'Viajes en el pueblo.',
  vehicle_make: 'Toyota',
  vehicle_model: 'Etios',
  vehicle_color: 'Gris',
  vehicle_seats: 4,
  driver_services: [
    { services: { slug: 'larga-distancia', name: 'Larga distancia' } },
    { services: { slug: 'dentro-del-pueblo', name: 'Dentro del pueblo' } },
    { services: null },
  ],
}

describe('toTown', () => {
  it('groups the shift configuration', () => {
    expect(
      toTown({
        id: 'l1',
        slug: 'totoras',
        name: 'Totoras',
        province: 'Santa Fe',
        time_zone: 'America/Argentina/Buenos_Aires',
        day_shift_start: '06:00:00',
        night_shift_start: '22:00:00',
      }),
    ).toEqual({
      id: 'l1',
      slug: 'totoras',
      name: 'Totoras',
      province: 'Santa Fe',
      config: { timeZone: 'America/Argentina/Buenos_Aires', dayShiftStart: '06:00:00', nightShiftStart: '22:00:00' },
    })
  })
})

describe('toPublicDriver', () => {
  it('converts to camelCase, groups the vehicle and sorts the services by name', () => {
    expect(toPublicDriver(DRIVER_ROW)).toEqual({
      id: 'c1',
      slug: 'ana-perez',
      name: 'Ana Pérez',
      photoPath: null,
      phone: '+5493476000101',
      whatsapp: null,
      bio: 'Viajes en el pueblo.',
      vehicle: { make: 'Toyota', model: 'Etios', color: 'Gris', seats: 4 },
      services: [
        { slug: 'dentro-del-pueblo', name: 'Dentro del pueblo' },
        { slug: 'larga-distancia', name: 'Larga distancia' },
      ],
    })
  })
})

describe('summarizeDriver', () => {
  it('keeps only what a list needs, with the vehicle as text', () => {
    expect(summarizeDriver(toPublicDriver(DRIVER_ROW))).toEqual({
      id: 'c1',
      slug: 'ana-perez',
      name: 'Ana Pérez',
      photoPath: null,
      phone: '+5493476000101',
      whatsapp: null,
      vehicle: 'Toyota Etios · Gris · 4 lugares',
    })
  })
})

describe('toPublicDutyShift', () => {
  it('keeps slug and photo as null when the profile is not visible', () => {
    expect(
      toPublicDutyShift({
        date: '2026-12-01',
        period: 'night',
        driver_id: 'c9',
        name: 'Iván Molina',
        phone: '+5493476000109',
        whatsapp: null,
        slug: null,
        photo_path: null,
      }),
    ).toEqual({
      date: '2026-12-01',
      period: 'night',
      driverId: 'c9',
      name: 'Iván Molina',
      phone: '+5493476000109',
      whatsapp: null,
      slug: null,
      photoPath: null,
    })
  })
})

describe('toFare', () => {
  it('converts to camelCase', () => {
    expect(toFare({ destination_id: 'd1', driver_id: null, price: 45000, updated_at: '2026-11-01T00:00:00+00:00' })).toEqual({
      destinationId: 'd1',
      driverId: null,
      price: 45000,
      updatedAt: '2026-11-01T00:00:00+00:00',
    })
  })
})

describe('toPublicSharedRide', () => {
  it('converts to camelCase and keeps the driver data nested', () => {
    expect(
      toPublicSharedRide({
        id: 'v1',
        origin: 'Totoras',
        destination: 'Rosario',
        departs_at: '2026-12-02T10:00:00+00:00',
        total_seats: 5,
        available_seats: 4,
        price_per_person: 12000,
        meeting_point: 'Plaza San Martín',
        notes: null,
        drivers: { id: 'd2', name: 'Bruno Gómez', slug: 'bruno-gomez', photo_path: null, phone: '+5493476000102', whatsapp: null },
      }),
    ).toEqual({
      id: 'v1',
      origin: 'Totoras',
      destination: 'Rosario',
      departsAt: '2026-12-02T10:00:00+00:00',
      totalSeats: 5,
      availableSeats: 4,
      pricePerPerson: 12000,
      meetingPoint: 'Plaza San Martín',
      notes: null,
      driver: { id: 'd2', name: 'Bruno Gómez', slug: 'bruno-gomez', photoPath: null, phone: '+5493476000102', whatsapp: null },
    })
  })
})

describe('toAvailability', () => {
  it('converts to camelCase', () => {
    expect(toAvailability({ driver_id: 'c1', available_until: '2026-12-01T18:00:00+00:00' })).toEqual({
      driverId: 'c1',
      availableUntil: '2026-12-01T18:00:00+00:00',
    })
  })
})

describe('toBusTrip', () => {
  it('orders the stops and turns times into minutes of the service day', () => {
    const trip = toBusTrip({
      id: 't1',
      route_name: 'Por Cañada de Gómez',
      notes: null,
      service_days: ['weekday'],
      valid_from: null,
      valid_until: null,
      bus_companies: { name: 'Expreso Pampa' },
      bus_trip_stops: [
        { stop_sequence: 2, departs_at: '00:15:00', day_offset: 1, bus_stops: { name: 'Terminal de Rosario', locality: 'Rosario', town_id: null } },
        { stop_sequence: 1, departs_at: '22:45:00', day_offset: 0, bus_stops: { name: 'Terminal de Totoras', locality: 'Totoras', town_id: 'town' } },
      ],
    })
    expect(trip.company).toBe('Expreso Pampa')
    expect(trip.stops).toEqual([
      { name: 'Terminal de Totoras', locality: 'Totoras', townId: 'town', minutes: 1365 },
      { name: 'Terminal de Rosario', locality: 'Rosario', townId: null, minutes: 1455 },
    ])
  })
})
