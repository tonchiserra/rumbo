import Image from 'next/image'
import { ViewTransition } from 'react'
import { publicPhotoUrl } from '@/lib/data/photos'
import { initials } from '@/lib/domain/format'
import { publicEnv } from '@/lib/env'

const SIZES = {
  small: { px: 48, className: 'size-12 text-base' },
  large: { px: 96, className: 'size-24 text-2xl' },
} as const

/**
 * The driver's photo or their initials.
 * `transitionId` makes it a shared element between the directory card and the profile (spec 10.2).
 * Pass it ONLY there: two elements with the same name on the same page break the transition.
 * `unoptimized`: photos are already uploaded resized to ~512 px in WebP (spec, section 12).
 */
export function DriverAvatar({
  name,
  photoPath,
  size = 'small',
  transitionId,
}: {
  name: string
  photoPath: string | null
  size?: keyof typeof SIZES
  transitionId?: string
}) {
  const { px, className } = SIZES[size]
  const content = photoPath ? (
    <Image
      src={publicPhotoUrl(publicEnv().NEXT_PUBLIC_SUPABASE_URL, photoPath)}
      alt=""
      width={px}
      height={px}
      unoptimized
      className={`${className} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`${className} flex shrink-0 items-center justify-center rounded-full bg-accent/10 font-semibold text-foreground`}
    >
      {initials(name)}
    </span>
  )
  if (!transitionId) return content
  return (
    <ViewTransition name={`driver-photo-${transitionId}`} share="morph" default="none">
      {content}
    </ViewTransition>
  )
}
