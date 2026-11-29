'use server'

import { invalidateDutyShifts } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, success, type ActionResult } from '@/lib/actions/result'
import { adminContext } from '@/lib/admin/context'
import { listActiveDriverIds } from '@/lib/admin/drivers'
import { listDutyShiftRecords } from '@/lib/admin/duty-shifts'
import { addMonths, monthRange } from '@/lib/domain/calendar'
import { copyPreviousMonth } from '@/lib/domain/duty-grid'
import { dutyAssignmentSchema, monthSchema, type DutyAssignment } from '@/lib/validation/admin'

const RETURN_TO = '/admin/guardias'
const NOT_ACTIVE = 'Elegí un conductor activo de la localidad. Recargá la página.'

/**
 * Assigns a driver to one period of one date, or clears it (driverId null).
 * The town comes from adminContext, never from the client (decision 4): the row, the driver check and the
 * invalidated tag all use the managed town.
 */
export async function assignDutyShift(input: DutyAssignment): Promise<ActionResult> {
  const { supabase, town } = await adminContext(RETURN_TO)
  const parsed = dutyAssignmentSchema.safeParse(input)
  if (!parsed.success) return failureFromZod(parsed.error)
  const { date, period, driverId } = parsed.data

  if (driverId === null) {
    const { error } = await supabase
      .from('duty_shifts')
      .delete()
      .eq('town_id', town.id)
      .eq('date', date)
      .eq('period', period)
    if (error) return failureFromPostgres(error)
  } else {
    // Only an active driver of the managed town (duty_shifts_driver_fk also pins the town).
    const driver = await supabase
      .from('drivers')
      .select('status')
      .eq('id', driverId)
      .eq('town_id', town.id)
      .maybeSingle()
    if (driver.error) return failureFromPostgres(driver.error)
    if (driver.data?.status !== 'active') return failure('invalid', NOT_ACTIVE)
    // duty_shifts_unique (town_id, date, period): one statement replaces whoever had the slot.
    const { error } = await supabase
      .from('duty_shifts')
      .upsert({ town_id: town.id, date, period, driver_id: driverId }, { onConflict: 'town_id,date,period' })
    if (error) return failureFromPostgres(error)
  }

  invalidateDutyShifts(town.id)
  return success(undefined)
}

/**
 * "Copiar mes anterior" (decisions 1 and 2): fills only the empty slots of `month`, in one statement.
 * ignoreDuplicates is `on conflict do nothing`: a slot loaded in the meantime is kept, never overwritten,
 * and `select` returns only the rows really inserted.
 */
export async function copyPreviousMonthShifts(month: string): Promise<ActionResult<{ copied: number }>> {
  const { supabase, town } = await adminContext(RETURN_TO)
  const parsed = monthSchema.safeParse(month)
  if (!parsed.success) return failureFromZod(parsed.error)

  const [shifts, active] = await Promise.all([
    listDutyShiftRecords(supabase, town.id, monthRange(addMonths(parsed.data, -1)).from, monthRange(parsed.data).to),
    listActiveDriverIds(supabase, town.id),
  ])
  if (shifts.error !== null) return failureFromPostgres(shifts.error)
  if (active.error !== null) return failureFromPostgres(active.error)

  const copies = copyPreviousMonth(parsed.data, shifts.data, new Set(active.data))
  if (copies.length === 0) return success({ copied: 0 })

  const { data, error } = await supabase
    .from('duty_shifts')
    .upsert(
      copies.map((copy) => ({ town_id: town.id, date: copy.date, period: copy.period, driver_id: copy.driverId })),
      { onConflict: 'town_id,date,period', ignoreDuplicates: true },
    )
    .select('id')
  if (error) return failureFromPostgres(error)

  invalidateDutyShifts(town.id)
  return success({ copied: data.length })
}
