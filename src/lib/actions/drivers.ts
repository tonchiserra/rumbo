import 'server-only'
import { slugCandidates, slugify } from '@/lib/domain/slug'
import type { Database } from '@/lib/supabase/database.types'
import type { ServerSupabaseClient } from '@/lib/supabase/server'
import type { DriverData } from '@/lib/validation/driver'

type DriverInsert = Database['public']['Tables']['drivers']['Insert']
type DatabaseError = { code?: string; message: string }

const SLUG_ATTEMPTS = 5

function isSlugConflict(error: DatabaseError): boolean {
  return error.code === '23505' && error.message.includes('drivers_slug_unique')
}

/**
 * Inserts a driver with a slug generated on the server from the name (slugify + uniqueSlug, never typed
 * by the user). A driver only sees the slugs of visible drivers, so on a slug conflict it tries the next
 * candidate. Plan 4 (admin) reuses it.
 */
export async function insertDriverWithUniqueSlug(
  supabase: ServerSupabaseClient,
  row: Omit<DriverInsert, 'slug'>,
): Promise<{ id: string; slug: string } | { error: DatabaseError }> {
  // slugify() only leaves a-z, 0-9 and '-', so the LIKE pattern has no wildcards of its own.
  const base = slugify(row.name)
  const { data: existing, error: readError } = await supabase
    .from('drivers')
    .select('slug')
    .eq('town_id', row.town_id)
    .like('slug', `${base}%`)
  if (readError) return { error: readError }

  let lastError: DatabaseError = { message: 'No slug candidates' }
  for (const slug of slugCandidates(base, new Set(existing.map((driver) => driver.slug)), SLUG_ATTEMPTS)) {
    const { data, error } = await supabase.from('drivers').insert({ ...row, slug }).select('id, slug').single()
    if (!error) return data
    if (!isSlugConflict(error)) return { error }
    lastError = error
  }
  return { error: lastError }
}

/** Leaves exactly these catalog services on the driver. Unknown slugs are ignored. */
export async function syncDriverServices(
  supabase: ServerSupabaseClient,
  driverId: string,
  slugs: readonly string[],
): Promise<DatabaseError | null> {
  const { data: services, error } = await supabase.from('services').select('id, slug').in('slug', [...slugs])
  if (error) return error
  const wanted = services.map((service) => service.id)

  let remove = supabase.from('driver_services').delete().eq('driver_id', driverId)
  if (wanted.length > 0) remove = remove.not('service_id', 'in', `(${wanted.join(',')})`)
  const removed = await remove
  if (removed.error) return removed.error

  if (wanted.length === 0) return null
  const added = await supabase
    .from('driver_services')
    .upsert(
      wanted.map((serviceId) => ({ driver_id: driverId, service_id: serviceId })),
      { onConflict: 'driver_id,service_id', ignoreDuplicates: true },
    )
  return added.error
}

/** DriverData → columns of drivers that the driver may edit (the trigger protects the rest). */
export function driverColumns(data: DriverData) {
  return {
    name: data.name,
    phone: data.phone,
    whatsapp: data.whatsapp,
    bio: data.bio,
    vehicle_make: data.vehicleMake,
    vehicle_model: data.vehicleModel,
    vehicle_color: data.vehicleColor,
    vehicle_seats: data.vehicleSeats,
  } satisfies Partial<DriverInsert>
}
