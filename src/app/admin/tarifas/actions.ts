'use server'

import { invalidateFares } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, success, type ActionResult } from '@/lib/actions/result'
import { adminContext, type AdminContext } from '@/lib/admin/context'
import { moveItem, sortOrderChanges } from '@/lib/domain/ordering'
import { directionSchema, idSchema, readBaseFareForm, readDestinationForm } from '@/lib/validation/admin'

const RETURN_TO = '/admin/tarifas'
const DUPLICATE = 'Ya hay un destino con ese nombre.'
const MISSING = 'No encontramos ese destino. Recargá la página.'
const NOT_MOVED = 'No pudimos mover ese destino. Recargá la página.'

/** destinations_name_unique: two destinations of a town cannot share a name. */
function nameFailure(error: { code?: string; message: string }): ActionResult<never> {
  return error.code === '23505' ? failure('conflict', DUPLICATE, { name: DUPLICATE }) : failureFromPostgres(error)
}

/**
 * Admin, a valid id and a destination of the managed town (decision 4): a destination of another town
 * answers "not found", and the town used for invalidation is the one of the server.
 */
async function destinationOfTown(destinationId: unknown): Promise<ActionResult<AdminContext & { id: string }>> {
  const context = await adminContext(RETURN_TO)
  const id = idSchema.safeParse(destinationId)
  if (!id.success) return failure('invalid', MISSING)
  const { data, error } = await context.supabase
    .from('destinations')
    .select('id')
    .eq('id', id.data)
    .eq('town_id', context.town.id)
    .maybeSingle()
  if (error) return failureFromPostgres(error)
  if (!data) return failure('not-found', MISSING)
  return success({ ...context, id: data.id })
}

/** A new destination goes last; its base fare is loaded in its card. */
export async function addDestination(form: FormData): Promise<ActionResult<{ id: string }>> {
  const { supabase, town } = await adminContext(RETURN_TO)
  const parsed = readDestinationForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)
  const last = await supabase
    .from('destinations')
    .select('sort_order')
    .eq('town_id', town.id)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (last.error) return failureFromPostgres(last.error)
  const { data, error } = await supabase
    .from('destinations')
    .insert({ town_id: town.id, name: parsed.data.name, sort_order: (last.data?.sort_order ?? 0) + 1 })
    .select('id')
    .single()
  if (error) return nameFailure(error)
  invalidateFares(town.id)
  return success({ id: data.id })
}

export async function renameDestination(destinationId: string, form: FormData): Promise<ActionResult> {
  const checked = await destinationOfTown(destinationId)
  if (!checked.ok) return checked
  const { supabase, town, id } = checked.data
  const parsed = readDestinationForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)
  const { error } = await supabase.from('destinations').update({ name: parsed.data.name }).eq('id', id).eq('town_id', town.id)
  if (error) return nameFailure(error)
  invalidateFares(town.id)
  return success(undefined)
}

/** Moves a destination one place (decision 10). The whole new order goes in one upsert: never half saved. */
export async function moveDestination(destinationId: string, direction: 'up' | 'down'): Promise<ActionResult> {
  const { supabase, town } = await adminContext(RETURN_TO)
  const id = idSchema.safeParse(destinationId)
  const towards = directionSchema.safeParse(direction)
  if (!id.success || !towards.success) return failure('invalid', MISSING)

  const current = await supabase
    .from('destinations')
    .select('id, name, sort_order')
    .eq('town_id', town.id)
    .order('sort_order')
    .order('name')
  if (current.error) return failureFromPostgres(current.error)
  // Only the destinations of the managed town are in the list: any other id is "not found".
  if (!current.data.some((destination) => destination.id === id.data)) return failure('not-found', MISSING)
  const order = moveItem(
    current.data.map((destination) => destination.id),
    id.data,
    towards.data,
  )
  if (!order) return failure('conflict', NOT_MOVED)

  const changes = sortOrderChanges(
    current.data.map((destination) => ({ id: destination.id, name: destination.name, sortOrder: destination.sort_order })),
    order,
  )
  if (changes.length > 0) {
    const { error } = await supabase.from('destinations').upsert(
      changes.map((change) => ({ id: change.id, town_id: town.id, name: change.name, sort_order: change.sortOrder })),
      { onConflict: 'id' },
    )
    if (error) return failureFromPostgres(error)
  }
  invalidateFares(town.id)
  return success(undefined)
}

/** The town's base fare of a destination (driver_id null). fares_unique is NULLS NOT DISTINCT: one per destination. */
export async function saveBaseFare(destinationId: string, form: FormData): Promise<ActionResult> {
  const checked = await destinationOfTown(destinationId)
  if (!checked.ok) return checked
  const { supabase, town, id } = checked.data
  const parsed = readBaseFareForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)
  // updated_at is set by the fares_updated_at trigger: "actualizado hace X días" restarts (spec 8.3).
  const { error } = await supabase
    .from('fares')
    .upsert(
      { town_id: town.id, destination_id: id, driver_id: null, price: parsed.data.price },
      { onConflict: 'destination_id,driver_id' },
    )
  if (error) return failureFromPostgres(error)
  invalidateFares(town.id)
  return success(undefined)
}

export async function removeBaseFare(destinationId: string): Promise<ActionResult> {
  const checked = await destinationOfTown(destinationId)
  if (!checked.ok) return checked
  const { supabase, town, id } = checked.data
  const { error } = await supabase
    .from('fares')
    .delete()
    .eq('town_id', town.id)
    .eq('destination_id', id)
    .is('driver_id', null)
  if (error) return failureFromPostgres(error)
  invalidateFares(town.id)
  return success(undefined)
}
