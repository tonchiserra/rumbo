import Image from 'next/image'
import { initials } from '@/lib/domain/format'
import { cn } from './cn'

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl'

const SIZES: Record<AvatarSize, { px: number; className: string }> = {
  sm: { px: 40, className: 'size-10 rounded-xl text-sm' },
  md: { px: 56, className: 'size-14 rounded-[1.1rem] text-lg' },
  lg: { px: 96, className: 'size-24 rounded-[1.75rem] text-3xl' },
  xl: { px: 128, className: 'size-32 rounded-[2.5rem] text-4xl' },
}

/**
 * A person's photo, or their initials on the soft accent. Decorative (alt=""): the name is always
 * written next to it. `src` must be a full URL; `unoptimized` because photos are uploaded already
 * resized to ~512 px WebP (spec, section 12).
 */
export function Avatar({ name, src, size = 'md', className }: { name: string; src?: string | null; size?: AvatarSize; className?: string }) {
  const { px, className: sizeClass } = SIZES[size]
  if (src) {
    return <Image src={src} alt="" width={px} height={px} unoptimized className={cn(sizeClass, 'shrink-0 object-cover', className)} />
  }
  return (
    <span
      aria-hidden="true"
      className={cn(sizeClass, 'flex shrink-0 items-center justify-center bg-accent-soft font-display font-bold text-accent-ink', className)}
    >
      {initials(name)}
    </span>
  )
}
