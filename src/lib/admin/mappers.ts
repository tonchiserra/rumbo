import type { DriverAdminState, DriverStatus } from '@/lib/domain/driver-admin'
import type { DutyShiftRecord } from '@/lib/domain/duty-grid'
import { vehicleText } from '@/lib/domain/format'
import type { ShiftPeriod } from '@/lib/domain/shifts'

/** public.driver_source */
export type DriverSource = 'admin' | 'signup'

// Each row type describes what one admin select returns (drivers.ts, duty-shifts.ts, fares.ts).

export type AdminDriverRow = {
  id: string
  slug: string
  name: string
  phone: string
  whatsapp: string | null
  vehicle_make: string | null
  vehicle_model: string | null
  vehicle_color: string | null
  vehicle_seats: number | null
  status: DriverStatus
  visible: boolean
  source: DriverSource
  consented_at: string | null
  user_id: string | null
  created_at: string
  invitations: { expires_at: string; used_at: string | null }[]
}

export type AdminDriver = DriverAdminState & {
  id: string
  slug: string
  name: string
  phone: string
  whatsapp: string | null
  vehicle: string | null
  source: DriverSource
  createdAt: string
  /** Expiry of the newest invitation that can still be claimed. The token itself is never stored. */
  invitationExpiresAt: string | null
}

export function toAdminDriver(row: AdminDriverRow, now: Date): AdminDriver {
  const hasAccount = row.user_id !== null
  const usable = hasAccount
    ? []
    : row.invitations.filter((invitation) => invitation.used_at === null && Date.parse(invitation.expires_at) > now.getTime())
  const newest = usable.reduce<string | null>(
    (latest, invitation) =>
      latest === null || Date.parse(invitation.expires_at) > Date.parse(latest) ? invitation.expires_at : latest,
    null,
  )
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    phone: row.phone,
    whatsapp: row.whatsapp,
    vehicle: vehicleText({
      make: row.vehicle_make,
      model: row.vehicle_model,
      color: row.vehicle_color,
      seats: row.vehicle_seats,
    }),
    status: row.status,
    visible: row.visible,
    source: row.source,
    consentedAt: row.consented_at,
    hasAccount,
    createdAt: row.created_at,
    invitationExpiresAt: newest,
  }
}

export type DriverStateRow = {
  id: string
  town_id: string
  name: string
  status: DriverStatus
  visible: boolean
  consented_at: string | null
  user_id: string | null
}

export type DriverStateRecord = DriverAdminState & { id: string; townId: string; name: string }

export function toDriverState(row: DriverStateRow): DriverStateRecord {
  return {
    id: row.id,
    townId: row.town_id,
    name: row.name,
    status: row.status,
    visible: row.visible,
    consentedAt: row.consented_at,
    hasAccount: row.user_id !== null,
  }
}

export type DutyShiftRow = { date: string; period: ShiftPeriod; driver_id: string }

export function toDutyShiftRecord(row: DutyShiftRow): DutyShiftRecord {
  return { date: row.date, period: row.period, driverId: row.driver_id }
}

export type DestinationRow = { id: string; name: string; sort_order: number }
export type BaseFareRow = { destination_id: string; price: number; updated_at: string }

export type AdminDestination = {
  id: string
  name: string
  sortOrder: number
  baseFare: { price: number; updatedAt: string } | null
}

/** Destinations in the order received, each with its base fare (driver_id null) if it has one. */
export function toAdminDestinations(
  destinations: readonly DestinationRow[],
  fares: readonly BaseFareRow[],
): AdminDestination[] {
  const byDestination = new Map(fares.map((fare) => [fare.destination_id, fare]))
  return destinations.map((destination) => {
    const fare = byDestination.get(destination.id)
    return {
      id: destination.id,
      name: destination.name,
      sortOrder: destination.sort_order,
      baseFare: fare ? { price: fare.price, updatedAt: fare.updated_at } : null,
    }
  })
}
