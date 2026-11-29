'use server'

import { refresh } from 'next/cache'
import { driverColumns, insertDriverWithUniqueSlug, syncDriverServices } from '@/lib/actions/drivers'
import { invalidateVisibility } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, success, type ActionResult } from '@/lib/actions/result'
import { adminContext } from '@/lib/admin/context'
import { getDriverState } from '@/lib/admin/drivers'
import type { AdminSupabase } from '@/lib/admin/query'
import { DRIVER_PHOTOS_BUCKET } from '@/lib/data/photos'
import { availableDriverActions, type DriverAction } from '@/lib/domain/driver-admin'
import type { TablesUpdate } from '@/lib/supabase/database.types'
import { idSchema } from '@/lib/validation/admin'
import { readDriverForm } from '@/lib/validation/driver'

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

/**
 * Loaded by the admin (spec 8.5): active, hidden, source 'admin', no consent and no account until the
 * driver claims the invitation. The slug is generated on the server, never by the user (contract, section 3).
 */
export async function addDriver(form: FormData): Promise<ActionResult<{ id: string; name: string }>> {
  const { supabase, town } = await adminContext(RETURN_TO)
  const parsed = readDriverForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)
  const driver = parsed.data

  const inserted = await insertDriverWithUniqueSlug(supabase, {
    ...driverColumns(driver),
    town_id: town.id,
    status: 'active',
    visible: false,
    source: 'admin',
  })
  if ('error' in inserted) return failureFromPostgres(inserted.error)

  if (driver.services.length > 0) {
    const servicesError = await syncDriverServices(supabase, inserted.id, driver.services)
    if (servicesError) {
      // Two requests are not one transaction (decision 11): undo the driver so a retry leaves no duplicate.
      const undone = await supabase.from('drivers').delete().eq('id', inserted.id)
      if (undone.error) console.error(`[admin] could not undo driver ${inserted.id} after its services failed: ${undone.error.message}`)
      return failureFromPostgres(servicesError)
    }
  }

  // The new driver is hidden, so no public page changes (spec 5: invalidate only what changed).
  // refresh() re-renders this page so the card shows up in the list.
  refresh()
  return success({ id: inserted.id, name: driver.name })
}

/**
 * create_invitation() deletes the unused invitations of the driver, stores only the hash and returns the
 * token exactly once (spec 9.3). The token only travels back in this result (decision 8).
 */
export async function createDriverInvitation(driverId: string): Promise<ActionResult<{ token: string; expiresAt: string }>> {
  const checked = await checkDriverAction(driverId, 'invite')
  if (!checked.ok) return checked
  const { supabase, driverId: id } = checked.data
  const created = await supabase.rpc('create_invitation', { p_driver_id: id })
  if (created.error) {
    // P0002: the driver claimed their profile in the meantime.
    return created.error.code === 'P0002' ? failure('conflict', STALE) : failureFromPostgres(created.error)
  }
  const invitation = await supabase
    .from('invitations')
    .select('expires_at')
    .eq('driver_id', id)
    .is('used_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()
  if (invitation.error) return failureFromPostgres(invitation.error)
  // No public data changed: refresh() re-renders the list so the card knows about the pending invitation.
  refresh()
  return success({ token: created.data, expiresAt: invitation.data.expires_at })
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
