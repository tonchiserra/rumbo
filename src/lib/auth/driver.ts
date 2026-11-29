import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { failure, failureFromPostgres, type ActionResult } from '@/lib/actions/result'
import { toTown } from '@/lib/data/mappers'
import type { Town, Vehicle } from '@/lib/data/types'
import type { Database } from '@/lib/supabase/database.types'
import { createServerSupabaseClient, type ServerSupabaseClient } from '@/lib/supabase/server'
import { ADMIN_HOME_PATH, PANEL_PATH, REGISTRATION_PATH } from './return-path'
import { requireUser, userFromClient, type User } from './session'

export type DriverStatus = Database['public']['Enums']['driver_status']

/** The signed-in user's own driver profile, as the dashboard shows it. */
export type OwnDriver = {
  id: string
  slug: string
  name: string
  photoPath: string | null
  phone: string
  whatsapp: string | null
  bio: string | null
  vehicle: Vehicle
  /** Catalog slugs. */
  services: string[]
  status: DriverStatus
  visible: boolean
  town: Town
}

const TOWN_SELECT = 'towns(id, slug, name, province, time_zone, day_shift_start, night_shift_start)' as const

const OWN_DRIVER_SELECT =
  `id, slug, name, photo_path, phone, whatsapp, bio, vehicle_make, vehicle_model, vehicle_color, vehicle_seats, status, visible, driver_services(services(slug)), ${TOWN_SELECT}` as const

/**
 * RLS lets each driver read their own row ("drivers: each driver reads their own"), even when it is
 * pending or hidden. Call it after currentUser() or requireUser(): they await connection() first.
 */
export const getOwnDriver = cache(async (userId: string): Promise<OwnDriver | null> => {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('drivers').select(OWN_DRIVER_SELECT).eq('user_id', userId).maybeSingle()
  if (error) throw new Error(`Could not read the own driver: ${error.message}`)
  if (!data) return null
  return {
    id: data.id,
    slug: data.slug,
    name: data.name,
    photoPath: data.photo_path,
    phone: data.phone,
    whatsapp: data.whatsapp,
    bio: data.bio,
    vehicle: { make: data.vehicle_make, model: data.vehicle_model, color: data.vehicle_color, seats: data.vehicle_seats },
    services: data.driver_services.flatMap(({ services }) => (services ? [services.slug] : [])),
    status: data.status,
    visible: data.visible,
    town: toTown(data.towns),
  }
})

/**
 * For dashboard pages: no session → /ingresar?volver=…; admin → /admin/conductores (the admin never
 * uses the driver pages, spec 6); no driver profile → /registro.
 */
export async function requireDriver(returnTo: string): Promise<{ user: User; driver: OwnDriver }> {
  const user = await requireUser(returnTo)
  if (user.role === 'admin') redirect(ADMIN_HOME_PATH)
  const driver = await getOwnDriver(user.id)
  if (!driver) redirect(REGISTRATION_PATH)
  return { user, driver }
}

/** For /registro: no session → /ingresar?volver=…; admin → /admin/conductores; already a driver → /panel. */
export async function requireUnregisteredUser(returnTo: string): Promise<User> {
  const user = await requireUser(returnTo)
  if (user.role === 'admin') redirect(ADMIN_HOME_PATH)
  if (await getOwnDriver(user.id)) redirect(PANEL_PATH)
  return user
}

/** Only an active, visible driver shows up as available (spec 7, availabilities). */
export function canBeAvailable(driver: { status: DriverStatus; visible: boolean }): boolean {
  return driver.status === 'active' && driver.visible
}

export type DriverActionContext = {
  supabase: ServerSupabaseClient
  user: User
  driverId: string
  status: DriverStatus
  visible: boolean
  town: Town
}

/**
 * For Server Actions: checks the session again (contract, section 1) and returns the driver who can
 * write, or the failure to return. RLS blocks the same cases; this gives the Spanish message.
 */
export async function driverForAction(): Promise<DriverActionContext | ActionResult<never>> {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', 'Tu sesión venció. Volvé a ingresar.')
  const { data, error } = await supabase
    .from('drivers')
    .select(`id, status, visible, ${TOWN_SELECT}` as const)
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) return failureFromPostgres(error)
  if (!data) return failure('forbidden', 'Primero completá tu registro como conductor.')
  if (data.status === 'suspended') return failure('forbidden', 'Tu cuenta está suspendida: no podés hacer cambios.')
  return { supabase, user, driverId: data.id, status: data.status, visible: data.visible, town: toTown(data.towns) }
}
