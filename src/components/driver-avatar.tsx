import { ViewTransition } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { publicPhotoUrl } from '@/lib/data/photos'
import { publicEnv } from '@/lib/env'

const SIZES = { compact: 'sm', small: 'md', large: 'xl' } as const

/**
 * The driver's photo (from storage) or their initials: the UI kit Avatar.
 * `transitionId` makes it a shared element between the directory card and the profile (spec 10.2).
 * Pass it ONLY there: two elements with the same name on the same page break the transition.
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
  const src = photoPath ? publicPhotoUrl(publicEnv().NEXT_PUBLIC_SUPABASE_URL, photoPath) : null
  const content = <Avatar name={name} src={src} size={SIZES[size]} />
  if (!transitionId) return content
  return (
    <ViewTransition name={`driver-photo-${transitionId}`} share="morph" default="none">
      {content}
    </ViewTransition>
  )
}
