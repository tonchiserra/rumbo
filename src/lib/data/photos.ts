export const DRIVER_PHOTOS_BUCKET = 'driver-photos'

/** Public URL of a photo (the bucket is publicly readable; see the driver_photos_storage migration). */
export function publicPhotoUrl(supabaseUrl: string, photoPath: string): string {
  const base = supabaseUrl.replace(/\/+$/, '')
  const path = photoPath.split('/').map(encodeURIComponent).join('/')
  return `${base}/storage/v1/object/public/${DRIVER_PHOTOS_BUCKET}/${path}`
}
