import { outputSide, squareCrop } from '@/lib/domain/photo'

const QUALITY = 0.85

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY))
}

/**
 * Browser only. Crops the photo to a centered square, shrinks it to 512 px at most and encodes it as
 * WebP (spec 12). A browser that cannot encode WebP returns PNG from toBlob: then it uses JPEG.
 * createImageBitmap applies the EXIF orientation of phone photos. Throws when the file cannot be read.
 */
export async function resizePhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file)
  try {
    const crop = squareCrop(bitmap.width, bitmap.height)
    const side = outputSide(crop.size)
    const canvas = document.createElement('canvas')
    canvas.width = side
    canvas.height = side
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D is not available')
    // White under transparent PNGs: JPEG has no alpha and would turn it black.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, side, side)
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, crop.x, crop.y, crop.size, crop.size, 0, 0, side, side)

    const webp = await toBlob(canvas, 'image/webp')
    const blob = webp?.type === 'image/webp' ? webp : await toBlob(canvas, 'image/jpeg')
    if (!blob) throw new Error('Could not encode the photo')
    return new File([blob], blob.type === 'image/webp' ? 'photo.webp' : 'photo.jpg', { type: blob.type })
  } finally {
    bitmap.close()
  }
}
