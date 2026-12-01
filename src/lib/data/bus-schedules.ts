import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import type { BusFare, BusTrip } from '@/lib/domain/bus-schedules'
import { createPublicSupabaseClient } from '@/lib/supabase/public'
import { toBusFare, toBusTrip } from './mappers'
import { tags } from './tags'

const TRIP_SELECT =
  'id, route_name, notes, service_days, valid_from, valid_until, bus_companies!inner(name), bus_trip_stops(stop_sequence, departs_at, day_offset, bus_stops!inner(name, locality, town_id))' as const

/**
 * Every bus trip that stops in the town (going out or coming back), with all its stops. Loaded by the
 * admin with SQL, which does not revalidate: a change shows within the hour (cacheLife 'hours').
 */
export async function getBusTrips(townId: string): Promise<BusTrip[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.busSchedules())
  const client = createPublicSupabaseClient()
  const { data: visits, error: visitsError } = await client
    .from('bus_trip_stops')
    .select('trip_id, bus_stops!inner(town_id)')
    .eq('bus_stops.town_id', townId)
  if (visitsError) throw new Error(`Could not read the bus stops of the town: ${visitsError.message}`)
  const ids = [...new Set(visits.map((visit) => visit.trip_id))]
  if (ids.length === 0) return []
  const { data, error } = await client.from('bus_trips').select(TRIP_SELECT).in('id', ids)
  if (error) throw new Error(`Could not read the bus trips: ${error.message}`)
  return data.map(toBusTrip)
}

/** National holidays and the town's own, as ISO dates. */
export async function getHolidays(townId: string): Promise<string[]> {
  'use cache'
  cacheLife('days')
  cacheTag(tags.holidays())
  const { data, error } = await createPublicSupabaseClient()
    .from('holidays')
    .select('date')
    .or(`town_id.is.null,town_id.eq.${townId}`)
  if (error) throw new Error(`Could not read the holidays: ${error.message}`)
  return data.map((row) => row.date)
}

/** Ticket prices from the town, per company and destination. Loaded with SQL, like the schedules. */
export async function getBusFares(townId: string): Promise<BusFare[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(tags.busSchedules())
  const { data, error } = await createPublicSupabaseClient()
    .from('bus_fares')
    .select('destination_locality, price, updated_on, bus_companies!inner(name, cash_only)')
    .eq('town_id', townId)
  if (error) throw new Error(`Could not read the bus fares: ${error.message}`)
  return data.map(toBusFare)
}
