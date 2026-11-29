import { describe, expect, it } from 'vitest'
import { publicPhotoUrl } from './photos'

describe('publicPhotoUrl', () => {
  it('builds the public URL of the photos bucket', () => {
    expect(publicPhotoUrl('https://abc.supabase.co', 'c1/photo.webp')).toBe(
      'https://abc.supabase.co/storage/v1/object/public/driver-photos/c1/photo.webp',
    )
  })

  it('tolerates a trailing slash in the base URL and encodes each path segment', () => {
    expect(publicPhotoUrl('https://abc.supabase.co/', 'c1/my photo.webp')).toBe(
      'https://abc.supabase.co/storage/v1/object/public/driver-photos/c1/my%20photo.webp',
    )
  })
})
