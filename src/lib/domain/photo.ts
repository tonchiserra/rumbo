/** Side of the uploaded photo (spec 12: "about 512 px"). Avatars are round, so the photo is square. */
export const PHOTO_SIZE = 512

/** Limit of what reaches Storage (spec 12 and the driver-photos bucket: 2 MB). */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024

/** Limit of the picked original. Phone photos weigh 3 to 8 MB; the browser shrinks them before uploading. */
export const MAX_ORIGINAL_PHOTO_BYTES = 20 * 1024 * 1024

export const ORIGINAL_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const UPLOAD_PHOTO_TYPES = ['image/webp', 'image/jpeg'] as const
export type UploadPhotoType = (typeof UPLOAD_PHOTO_TYPES)[number]

type FileInfo = { type: string; size: number }

/** Checks the picked original before resizing it in the browser. Returns the Spanish message or null. */
export function checkOriginalPhoto({ type, size }: FileInfo): string | null {
  if (!(ORIGINAL_PHOTO_TYPES as readonly string[]).includes(type)) return 'Elegí una foto en JPG, PNG o WebP.'
  if (size === 0) return 'La foto está vacía. Probá con otra.'
  if (size > MAX_ORIGINAL_PHOTO_BYTES) return 'La foto pesa demasiado (máximo 20 MB). Probá con otra.'
  return null
}

export function isUploadPhotoType(type: string): type is UploadPhotoType {
  return (UPLOAD_PHOTO_TYPES as readonly string[]).includes(type)
}

/** Checks the resized photo on the server, before uploading it to Storage. */
export function checkUploadedPhoto({ type, size }: FileInfo): string | null {
  if (!isUploadPhotoType(type)) return 'La foto tiene que estar en WebP o JPG.'
  if (size === 0 || size > MAX_PHOTO_BYTES) return 'La foto tiene que pesar menos de 2 MB.'
  return null
}

/** How many leading bytes photoTypeFromBytes() needs. */
export const PHOTO_SIGNATURE_BYTES = 12

function hasAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  return [...text].every((char, index) => bytes[offset + index] === char.charCodeAt(0))
}

/**
 * The type the file really has, from its first bytes. The type a request declares is chosen by the
 * client, and the bucket is publicly readable: the server only uploads what is really WebP or JPEG.
 */
export function photoTypeFromBytes(bytes: Uint8Array): UploadPhotoType | null {
  if (bytes.length >= PHOTO_SIGNATURE_BYTES && hasAscii(bytes, 0, 'RIFF') && hasAscii(bytes, 8, 'WEBP')) return 'image/webp'
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  return null
}

/** Centered square crop of an image. */
export function squareCrop(width: number, height: number): { x: number; y: number; size: number } {
  const size = Math.min(width, height)
  return { x: Math.floor((width - size) / 2), y: Math.floor((height - size) / 2), size }
}

/** Side of the output: never upscales a small photo. */
export function outputSide(cropSize: number): number {
  return Math.min(PHOTO_SIZE, cropSize)
}

/** Storage path: `{driver_id}/{uuid}.webp` (spec 7). Browsers that cannot encode WebP upload JPEG. */
export function photoPath(driverId: string, id: string, type: UploadPhotoType): string {
  return `${driverId}/${id}.${type === 'image/webp' ? 'webp' : 'jpg'}`
}

/** Only photos inside the driver's own folder are deleted when replaced. */
export function isOwnPhotoPath(path: string, driverId: string): boolean {
  const folder = `${driverId}/`
  return path.startsWith(folder) && path.length > folder.length && !path.includes('..')
}
