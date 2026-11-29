import type { Fare } from '@/lib/domain/fares'
import type { ShiftConfig, ShiftPeriod } from '@/lib/domain/shifts'

export type Town = { id: string; slug: string; name: string; province: string; config: ShiftConfig }

export type Service = { slug: string; name: string }

export type Vehicle = { make: string | null; model: string | null; color: string | null; seats: number | null }

export type PublicDriver = {
  id: string
  slug: string
  name: string
  photoPath: string | null
  phone: string
  whatsapp: string | null
  bio: string | null
  vehicle: Vehicle
  services: Service[]
}

/** The minimum to show a driver in a list. This is what gets passed to Client Components. */
export type DriverSummary = Pick<PublicDriver, 'id' | 'slug' | 'name' | 'photoPath' | 'phone' | 'whatsapp'> & {
  vehicle: string | null
}

export type PublicDutyShift = {
  date: string
  period: ShiftPeriod
  driverId: string
  name: string
  phone: string
  whatsapp: string | null
  /** null if the driver's profile is not visible (spec 8.5). */
  slug: string | null
  photoPath: string | null
}

export type Destination = { id: string; name: string }

export type TownFares = { destinations: Destination[]; fares: Fare[] }

export type PublicSharedRide = {
  id: string
  origin: string
  destination: string
  departsAt: string
  totalSeats: number
  availableSeats: number
  pricePerPerson: number
  meetingPoint: string | null
  notes: string | null
  driver: { name: string; slug: string; phone: string; whatsapp: string | null }
}

export type Availability = { driverId: string; availableUntil: string }
