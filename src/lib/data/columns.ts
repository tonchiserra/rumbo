/**
 * Public columns of `drivers`. The anon role has SELECT only on these (security migration),
 * so anonymous reads list columns: never `select('*')`.
 * They are `as const` so supabase-js infers the type of each row.
 */
export const PUBLIC_DRIVER_COLUMNS =
  'id, slug, name, photo_path, phone, whatsapp, bio, vehicle_make, vehicle_model, vehicle_color, vehicle_seats' as const

/** Driver with their services, through the join table. */
export const DRIVER_SELECT = `${PUBLIC_DRIVER_COLUMNS}, driver_services(services(slug, name))` as const

/** `!inner` drops the ride if RLS hides the driver. */
export const SHARED_RIDE_SELECT =
  'id, origin, destination, departs_at, total_seats, available_seats, price_per_person, meeting_point, notes, drivers!inner(id, name, slug, photo_path, phone, whatsapp)' as const

export const TOWN_COLUMNS = 'id, slug, name, province, time_zone, day_shift_start, night_shift_start' as const

export const CARPOOL_SELECT =
  'id, origin, destination, departs_at, total_seats, available_seats, contribution, meeting_point, notes, contact_name, contact_phone' as const
