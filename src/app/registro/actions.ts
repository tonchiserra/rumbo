'use server'

import { redirect } from 'next/navigation'
import { driverColumns, insertDriverWithUniqueSlug, syncDriverServices } from '@/lib/actions/drivers'
import { ERROR_MESSAGES, failure, failureFromPostgres, fieldErrors, type ActionResult } from '@/lib/actions/result'
import { userFromClient } from '@/lib/auth/session'
import { DEFAULT_TOWN } from '@/lib/config/app'
import { getTown } from '@/lib/data/towns'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { readDriverForm } from '@/lib/validation/driver'
import { formChecked } from '@/lib/validation/form-data'

const CONSENT_MESSAGE = 'Para registrarte tenés que aceptar que se publiquen tus datos.'
const ADMIN_CANNOT_REGISTER = 'Con la cuenta de administración no podés registrarte como conductor.'

/**
 * Self-registration (spec 9.4 B). The protect_driver_columns trigger forces status = pending,
 * visible = false, source = signup, user_id = auth.uid() and consented_at = now().
 * Nothing public changes (the driver is hidden), so no cache is invalidated.
 */
export async function registerDriver(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const supabase = await createServerSupabaseClient()
  const user = await userFromClient(supabase)
  if (!user) return failure('unauthenticated', ERROR_MESSAGES.unauthenticated)
  // The page sends the admin to /admin/conductores; this covers a direct POST.
  if (user.role === 'admin') return failure('forbidden', ADMIN_CANNOT_REGISTER)

  const parsed = readDriverForm(form)
  const consent = formChecked(form, 'consent')
  if (!parsed.success || !consent) {
    const fields = parsed.success ? {} : fieldErrors(parsed.error)
    if (!consent) fields.consent = CONSENT_MESSAGE
    return failure('invalid', ERROR_MESSAGES.invalid, fields)
  }

  // A single town for now (spec 6): registration happens there.
  const town = await getTown(DEFAULT_TOWN)
  if (!town) return failure('internal', ERROR_MESSAGES.internal)

  const existing = await supabase.from('drivers').select('id').eq('user_id', user.id).maybeSingle()
  if (existing.error) return failureFromPostgres(existing.error)
  if (existing.data) redirect('/panel')

  const inserted = await insertDriverWithUniqueSlug(supabase, {
    ...driverColumns(parsed.data),
    town_id: town.id,
    user_id: user.id,
  })
  if ('error' in inserted) {
    // Registered from two tabs at once: the profile already exists.
    if (inserted.error.code === '23505' && inserted.error.message.includes('drivers_user_id_key')) redirect('/panel')
    return failureFromPostgres(inserted.error)
  }

  const servicesError = await syncDriverServices(supabase, inserted.id, parsed.data.services)
  // The profile exists already; the driver can pick the services again in /panel/perfil.
  if (servicesError) console.error(`[registro] driver ${inserted.id} saved without services: ${servicesError.message}`)

  redirect('/panel')
}
