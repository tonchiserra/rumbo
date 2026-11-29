import { describe, expect, it } from 'vitest'
import {
  checkOriginalPhoto,
  checkUploadedPhoto,
  isOwnPhotoPath,
  isUploadPhotoType,
  MAX_ORIGINAL_PHOTO_BYTES,
  MAX_PHOTO_BYTES,
  outputSide,
  photoPath,
  PHOTO_SIGNATURE_BYTES,
  photoTypeFromBytes,
  squareCrop,
} from './photo'

describe('checkOriginalPhoto', () => {
  it('accepts JPG, PNG and WebP up to 20 MB', () => {
    expect(checkOriginalPhoto({ type: 'image/jpeg', size: 5_000_000 })).toBeNull()
    expect(checkOriginalPhoto({ type: 'image/png', size: 1 })).toBeNull()
    expect(checkOriginalPhoto({ type: 'image/webp', size: MAX_ORIGINAL_PHOTO_BYTES })).toBeNull()
  })

  it('rejects other types, empty files and huge ones', () => {
    expect(checkOriginalPhoto({ type: 'application/pdf', size: 10 })).toBe('Elegí una foto en JPG, PNG o WebP.')
    expect(checkOriginalPhoto({ type: 'image/svg+xml', size: 10 })).not.toBeNull()
    expect(checkOriginalPhoto({ type: '', size: 10 })).not.toBeNull()
    expect(checkOriginalPhoto({ type: 'image/jpeg', size: 0 })).toBe('La foto está vacía. Probá con otra.')
    expect(checkOriginalPhoto({ type: 'image/jpeg', size: MAX_ORIGINAL_PHOTO_BYTES + 1 })).toBe(
      'La foto pesa demasiado (máximo 20 MB). Probá con otra.',
    )
  })
})

describe('checkUploadedPhoto', () => {
  it('only WebP or JPEG up to 2 MB reach Storage', () => {
    expect(checkUploadedPhoto({ type: 'image/webp', size: 80_000 })).toBeNull()
    expect(checkUploadedPhoto({ type: 'image/jpeg', size: MAX_PHOTO_BYTES })).toBeNull()
    expect(checkUploadedPhoto({ type: 'image/png', size: 80_000 })).toBe('La foto tiene que estar en WebP o JPG.')
    expect(checkUploadedPhoto({ type: 'image/webp', size: MAX_PHOTO_BYTES + 1 })).toBe('La foto tiene que pesar menos de 2 MB.')
    expect(checkUploadedPhoto({ type: 'image/webp', size: 0 })).not.toBeNull()
  })

  it('narrows the upload types', () => {
    expect(isUploadPhotoType('image/webp')).toBe(true)
    expect(isUploadPhotoType('image/jpeg')).toBe(true)
    expect(isUploadPhotoType('image/png')).toBe(false)
  })
})

describe('photoTypeFromBytes', () => {
  const bytes = (...values: (number | string)[]) =>
    Uint8Array.from(values.flatMap((value) => (typeof value === 'string' ? [...value].map((c) => c.charCodeAt(0)) : [value])))

  it('recognizes WebP and JPEG by their first bytes', () => {
    expect(photoTypeFromBytes(bytes('RIFF', 0x24, 0x10, 0, 0, 'WEBP'))).toBe('image/webp')
    expect(photoTypeFromBytes(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 'JFIF', 0))).toBe('image/jpeg')
  })

  it('rejects anything else, whatever type the request declared', () => {
    expect(photoTypeFromBytes(bytes(0x89, 'PNG', 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d))).toBeNull()
    expect(photoTypeFromBytes(bytes('RIFF', 0, 0, 0, 0, 'WAVE'))).toBeNull()
    expect(photoTypeFromBytes(bytes('<html><body>'))).toBeNull()
    expect(photoTypeFromBytes(bytes(0xff, 0xd8))).toBeNull()
    expect(photoTypeFromBytes(new Uint8Array())).toBeNull()
  })

  it('needs no more than the signature bytes', () => {
    expect(PHOTO_SIGNATURE_BYTES).toBe(12)
  })
})

describe('squareCrop and outputSide', () => {
  it('crops the center of a landscape or portrait photo', () => {
    expect(squareCrop(4000, 3000)).toEqual({ x: 500, y: 0, size: 3000 })
    expect(squareCrop(3000, 4000)).toEqual({ x: 0, y: 500, size: 3000 })
    expect(squareCrop(601, 600)).toEqual({ x: 0, y: 0, size: 600 })
    expect(squareCrop(600, 600)).toEqual({ x: 0, y: 0, size: 600 })
  })

  it('shrinks to 512 px but never upscales', () => {
    expect(outputSide(3000)).toBe(512)
    expect(outputSide(512)).toBe(512)
    expect(outputSide(300)).toBe(300)
  })
})

describe('photo paths', () => {
  it('goes in the driver folder with the extension of the type', () => {
    expect(photoPath('d1', 'u1', 'image/webp')).toBe('d1/u1.webp')
    expect(photoPath('d1', 'u1', 'image/jpeg')).toBe('d1/u1.jpg')
  })

  it('only the own folder counts as own', () => {
    expect(isOwnPhotoPath('d1/u1.webp', 'd1')).toBe(true)
    expect(isOwnPhotoPath('d2/u1.webp', 'd1')).toBe(false)
    expect(isOwnPhotoPath('d10/u1.webp', 'd1')).toBe(false)
    expect(isOwnPhotoPath('d1/../d2/u1.webp', 'd1')).toBe(false)
    expect(isOwnPhotoPath('d1/', 'd1')).toBe(false)
  })
})
