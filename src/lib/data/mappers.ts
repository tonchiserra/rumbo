import type { BusFare, BusTrip, ServiceDay } from '@/lib/domain/bus-schedules'
import type { Fare } from '@/lib/domain/fares'
import { vehicleText } from '@/lib/domain/format'
import type { ShiftPeriod } from '@/lib/domain/shifts'
import type { Availability, DriverSummary, PublicCarpool, PublicDriver, PublicDutyShift, PublicSharedRide, Town } from './types'

// The row types describe what each select in @/lib/data/columns returns.
// Nullable fields accept null even when the generated type says string (this happens with the public_duty_shifts columns).

export type TownRow = {
  id: string
  slug: string
  name: string
  province: string
  time_zone: string
  day_shift_start: string
  night_shift_start: string
}

export function toTown(row: TownRow): Town {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    province: row.province,
    config: {
      timeZone: row.time_zone,
      dayShiftStart: row.day_shift_start,
      nightShiftStart: row.night_shift_start,
    },
  }
}

export type DriverRow = {
  id: string
  slug: string
  name: string
  photo_path: string | null
  phone: string
  whatsapp: string | null
  bio: string | null
  vehicle_make: string | null
  vehicle_model: string | null
  vehicle_color: string | null
  vehicle_seats: number | null
  driver_services: { services: { slug: string; name: string } | null }[]
}

export function toPublicDriver(row: DriverRow): PublicDriver {
  const services = row.driver_services
    .flatMap(({ services: service }) => (service ? [{ slug: service.slug, name: service.name }] : []))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    photoPath: row.photo_path,
    phone: row.phone,
    whatsapp: row.whatsapp,
    bio: row.bio,
    vehicle: {
      make: row.vehicle_make,
      model: row.vehicle_model,
      color: row.vehicle_color,
      seats: row.vehicle_seats,
    },
    services,
  }
}

export function summarizeDriver(driver: PublicDriver): DriverSummary {
  return {
    id: driver.id,
    slug: driver.slug,
    name: driver.name,
    photoPath: driver.photoPath,
    phone: driver.phone,
    whatsapp: driver.whatsapp,
    vehicle: vehicleText(driver.vehicle),
  }
}

export type PublicDutyShiftRow = {
  date: string
  period: ShiftPeriod
  driver_id: string
  name: string
  phone: string
  whatsapp: string | null
  slug: string | null
  photo_path: string | null
}

export function toPublicDutyShift(row: PublicDutyShiftRow): PublicDutyShift {
  return {
    date: row.date,
    period: row.period,
    driverId: row.driver_id,
    name: row.name,
    phone: row.phone,
    whatsapp: row.whatsapp,
    slug: row.slug,
    photoPath: row.photo_path,
  }
}

export type FareRow = { destination_id: string; driver_id: string | null; price: number; updated_at: string }

export function toFare(row: FareRow): Fare {
  return {
    destinationId: row.destination_id,
    driverId: row.driver_id,
    price: row.price,
    updatedAt: row.updated_at,
  }
}

export type SharedRideRow = {
  id: string
  origin: string
  destination: string
  departs_at: string
  total_seats: number
  available_seats: number
  price_per_person: number
  meeting_point: string | null
  notes: string | null
  drivers: { id: string; name: string; slug: string; photo_path: string | null; phone: string; whatsapp: string | null }
}

export function toPublicSharedRide(row: SharedRideRow): PublicSharedRide {
  return {
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    departsAt: row.departs_at,
    totalSeats: row.total_seats,
    availableSeats: row.available_seats,
    pricePerPerson: row.price_per_person,
    meetingPoint: row.meeting_point,
    notes: row.notes,
    driver: {
      id: row.drivers.id,
      name: row.drivers.name,
      slug: row.drivers.slug,
      photoPath: row.drivers.photo_path,
      phone: row.drivers.phone,
      whatsapp: row.drivers.whatsapp,
    },
  }
}

export type AvailabilityRow = { driver_id: string; available_until: string }

export function toAvailability(row: AvailabilityRow): Availability {
  return { driverId: row.driver_id, availableUntil: row.available_until }
}

export type BusTripRow = {
  id: string
  route_name: string | null
  notes: string | null
  service_days: ServiceDay[]
  valid_from: string | null
  valid_until: string | null
  bus_companies: { name: string }
  bus_trip_stops: {
    stop_sequence: number
    departs_at: string
    day_offset: number
    bus_stops: { name: string; locality: string; town_id: string | null }
  }[]
}

/** Stops in order, with their time as minutes after the service day's midnight ("06:05:00" → 365). */
export function toBusTrip(row: BusTripRow): BusTrip {
  return {
    id: row.id,
    company: row.bus_companies.name,
    route: row.route_name,
    notes: row.notes,
    serviceDays: row.service_days,
    validFrom: row.valid_from,
    validUntil: row.valid_until,
    stops: [...row.bus_trip_stops]
      .sort((a, b) => a.stop_sequence - b.stop_sequence)
      .map((visit) => {
        const [hours = 0, minutes = 0] = visit.departs_at.split(':').map(Number)
        return {
          name: visit.bus_stops.name,
          locality: visit.bus_stops.locality,
          townId: visit.bus_stops.town_id,
          minutes: visit.day_offset * 1440 + hours * 60 + minutes,
        }
      }),
  }
}

export type BusFareRow = {
  destination_locality: string
  price: number
  updated_on: string
  bus_companies: { name: string; cash_only: boolean }
}

export function toBusFare(row: BusFareRow): BusFare {
  return {
    company: row.bus_companies.name,
    destination: row.destination_locality,
    price: row.price,
    updatedOn: row.updated_on,
    cashOnly: row.bus_companies.cash_only,
  }
}

export type CarpoolRow = {
  id: string
  origin: string
  destination: string
  departs_at: string
  total_seats: number
  available_seats: number
  contribution: number | null
  meeting_point: string | null
  notes: string | null
  contact_name: string
  contact_phone: string
}

export function toPublicCarpool(row: CarpoolRow): PublicCarpool {
  return {
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    departsAt: row.departs_at,
    totalSeats: row.total_seats,
    availableSeats: row.available_seats,
    contribution: row.contribution,
    meetingPoint: row.meeting_point,
    notes: row.notes,
    contactName: row.contact_name,
    contactPhone: row.contact_phone,
  }
}
