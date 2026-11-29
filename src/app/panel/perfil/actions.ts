'use server'

import { driverColumns, syncDriverServices } from '@/lib/actions/drivers'
import { invalidateProfile } from '@/lib/actions/invalidate'
import { failure, failureFromPostgres, failureFromZod, isFailure, success, type ActionResult } from '@/lib/actions/result'
import { driverForAction } from '@/lib/auth/driver'
import { DRIVER_PHOTOS_BUCKET } from '@/lib/data/photos'
import { checkUploadedPhoto, isOwnPhotoPath, PHOTO_SIGNATURE_BYTES, photoPath, photoTypeFromBytes } from '@/lib/domain/photo'
import { readDriverForm } from '@/lib/validation/driver'

/** Name, phones, bio, vehicle and services of the signed-in driver (spec 8.5). */
export async function updateProfile(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const context = await driverForAction()
  if (isFailure(context)) return context
  const parsed = readDriverForm(form)
  if (!parsed.success) return failureFromZod(parsed.error)

  const { supabase, driverId, town } = context
  const { error } = await supabase.from('drivers').update(driverColumns(parsed.data)).eq('id', driverId)
  if (error) return failureFromPostgres(error)
  const servicesError = await syncDriverServices(supabase, driverId, parsed.data.services)
  // The row is already saved: the public pages must show it even if the services failed.
  invalidateProfile(town.id, driverId)
  if (servicesError) return failureFromPostgres(servicesError)
  return success(undefined)
}

const PHOTO_TYPE_MESSAGE = 'La foto tiene que estar en WebP o JPG.'
const UPLOAD_FAILED_MESSAGE = 'No pudimos subir la foto. Probá de nuevo en unos segundos.'

/**
 * Receives the photo already resized in the browser (~512 px WebP) and uploads it with the driver's
 * session: the Storage policies only allow their own {driver_id}/ folder. Each upload is a new
 * {uuid} path (public CDN cache without invalidation); the previous photo is deleted afterwards.
 */
export async function uploadPhoto(
  _previous: ActionResult<{ photoPath: string }> | null,
  form: FormData,
): Promise<ActionResult<{ photoPath: string }>> {
  const context = await driverForAction()
  if (isFailure(context)) return context

  const photo = form.get('photo')
  if (!(photo instanceof File)) return failure('invalid', 'Elegí una foto.')
  const problem = checkUploadedPhoto(photo)
  if (problem) return failure('invalid', problem)
  // The declared type comes from the client: the first bytes have to agree with it.
  const type = photoTypeFromBytes(new Uint8Array(await photo.slice(0, PHOTO_SIGNATURE_BYTES).arrayBuffer()))
  if (type !== photo.type) return failure('invalid', PHOTO_TYPE_MESSAGE)

  const { supabase, driverId, town } = context
  const previous = await supabase.from('drivers').select('photo_path').eq('id', driverId).single()
  if (previous.error) return failureFromPostgres(previous.error)

  const storage = supabase.storage.from(DRIVER_PHOTOS_BUCKET)
  const path = photoPath(driverId, crypto.randomUUID(), type)
  const uploaded = await storage.upload(path, photo, { contentType: type, cacheControl: '31536000', upsert: false })
  if (uploaded.error) {
    console.error(`[perfil] could not upload the photo: ${uploaded.error.message}`)
    return failure('internal', UPLOAD_FAILED_MESSAGE)
  }

  const updated = await supabase.from('drivers').update({ photo_path: path }).eq('id', driverId)
  if (updated.error) {
    const removed = await storage.remove([path])
    if (removed.error) console.error(`[perfil] could not delete the unused photo ${path}: ${removed.error.message}`)
    return failureFromPostgres(updated.error)
  }

  const oldPath = previous.data.photo_path
  if (oldPath && oldPath !== path && isOwnPhotoPath(oldPath, driverId)) {
    const removed = await storage.remove([oldPath])
    if (removed.error) console.error(`[perfil] could not delete the previous photo: ${removed.error.message}`)
  }

  invalidateProfile(town.id, driverId)
  return success({ photoPath: path })
}
