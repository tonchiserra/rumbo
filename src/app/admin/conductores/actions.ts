'use server'

import { invalidateVisibility } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, success, type ActionResult } from '@/lib/actions/result'
import { adminContext } from '@/lib/admin/context'
import { getDriverState } from '@/lib/admin/drivers'
import type { AdminSupabase } from '@/lib/admin/query'
import { DRIVER_PHOTOS_BUCKET } from '@/lib/data/photos'
import { availableDriverActions, type DriverAction } from '@/lib/domain/driver-admin'
import type { TablesUpdate } from '@/lib/supabase/database.types'
import { idSchema } from '@/lib/validation/admin'

const RETURN_TO = '/admin/conductores'
const MISSING = 'No encontramos ese conductor. Recargá la página.'
const STALE = 'El conductor cambió mientras mirabas la lista. Recargá la página.'
const PHOTO_FAILED = 'No pudimos borrar su foto. Probá de nuevo.'

type Checked = { supabase: AdminSupabase; driverId: string; townId: string }

/** Admin, a valid id of a driver of the managed town, and `action` still fits the driver as it is in the database now. */
async function checkDriverAction(driverId: unknown, action: DriverAction): Promise<ActionResult<Checked>> {
  const { supabase, town } = await adminContext(RETURN_TO)
  const id = idSchema.safeParse(driverId)
  if (!id.success) return failure('invalid', MISSING)
  const state = await getDriverState(supabase, id.data)
  if (state.error !== null) return failureFromPostgres(state.error)
  // The admin manages one town (decision 4): a driver of another town is not on their list.
  if (!state.data || state.data.townId !== town.id) return failure('not-found', MISSING)
  if (!availableDriverActions(state.data).includes(action)) return failure('conflict', STALE)
  return success({ supabase, driverId: id.data, townId: town.id })
}

async function updateDriver(driverId: unknown, action: DriverAction, changes: TablesUpdate<'drivers'>): Promise<ActionResult> {
  const checked = await checkDriverAction(driverId, action)
  if (!checked.ok) return checked
  const { supabase, driverId: id, townId } = checked.data
  const { error } = await supabase.from('drivers').update(changes).eq('id', id)
  if (error) return failureFromPostgres(error)
  // Visibility changes what RLS lets the public see in every list (plan 2, notes for plans 3 and 4).
  invalidateVisibility(townId, id)
  return success(undefined)
}

/** Self-registration approved: active and visible (spec 9.4 B). Signups already gave their consent. */
export async function approveDriver(driverId: string): Promise<ActionResult> {
  return updateDriver(driverId, 'approve', { status: 'active', visible: true })
}

/** The driver told the admin they accept publishing their data (spec 8.5): consent and visible. */
export async function recordDriverConsent(driverId: string): Promise<ActionResult> {
  return updateDriver(driverId, 'record-consent', { consented_at: new Date().toISOString(), visible: true })
}

export async function showDriver(driverId: string): Promise<ActionResult> {
  return updateDriver(driverId, 'show', { visible: true })
}

export async function hideDriver(driverId: string): Promise<ActionResult> {
  return updateDriver(driverId, 'hide', { visible: false })
}

export async function reactivateDriver(driverId: string): Promise<ActionResult> {
  return updateDriver(driverId, 'reactivate', { status: 'active' })
}

/** Spec 9.4 C. RLS hides the driver and blocks their writes; deleting the availability updates open pages (decision 7). */
export async function suspendDriver(driverId: string): Promise<ActionResult> {
  const checked = await checkDriverAction(driverId, 'suspend')
  if (!checked.ok) return checked
  const { supabase, driverId: id, townId } = checked.data
  const availability = await supabase.from('availabilities').delete().eq('driver_id', id)
  if (availability.error) return failureFromPostgres(availability.error)
  const { error } = await supabase.from('drivers').update({ status: 'suspended' }).eq('id', id)
  if (error) return failureFromPostgres(error)
  invalidateVisibility(townId, id)
  return success(undefined)
}

/** Deletes a pending signup (decision 6). Its photos go first: the bucket is publicly readable. */
export async function rejectDriver(driverId: string): Promise<ActionResult> {
  const checked = await checkDriverAction(driverId, 'reject')
  if (!checked.ok) return checked
  const { supabase, driverId: id, townId } = checked.data
  const photos = supabase.storage.from(DRIVER_PHOTOS_BUCKET)
  const listed = await photos.list(id)
  if (listed.error) return failure('internal', PHOTO_FAILED)
  if (listed.data.length > 0) {
    const removed = await photos.remove(listed.data.map((file) => `${id}/${file.name}`))
    if (removed.error) return failure('internal', PHOTO_FAILED)
  }
  // driver_services cascades. The status filter keeps an approved driver from being deleted by a stale click.
  const { error } = await supabase.from('drivers').delete().eq('id', id).eq('status', 'pending')
  if (error) return failureFromPostgres(error)
  invalidateVisibility(townId, id)
  return success(undefined)
}
