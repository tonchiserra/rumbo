import type { Fare } from '@/lib/domain/fares'
import { vehicleText } from '@/lib/domain/format'
import type { ShiftPeriod } from '@/lib/domain/shifts'
import type { Availability, DriverSummary, PublicDriver, PublicDutyShift, PublicSharedRide, Town } from './types'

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
  drivers: { name: string; slug: string; phone: string; whatsapp: string | null }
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
      name: row.drivers.name,
      slug: row.drivers.slug,
      phone: row.drivers.phone,
      whatsapp: row.drivers.whatsapp,
    },
  }
}

export type AvailabilityRow = { driver_id: string; available_until: string }

export function toAvailability(row: AvailabilityRow): Availability {
  return { driverId: row.driver_id, availableUntil: row.available_until }
}
