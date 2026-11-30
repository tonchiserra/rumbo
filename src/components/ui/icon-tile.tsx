import { Icon, type IconName } from '@/components/icon'
import { cn } from './cn'

type Tone = 'neutral' | 'accent'
type Size = 'sm' | 'md'

const TONES: Record<Tone, string> = {
  neutral: 'bg-background text-foreground',
  accent: 'bg-accent-soft text-accent-ink',
}

const SIZES: Record<Size, { tile: string; icon: string }> = {
  sm: { tile: 'size-10 rounded-full', icon: 'size-5' },
  md: { tile: 'size-12 rounded-2xl', icon: 'size-6' },
}

/**
 * An icon on a soft round (or rounded square) tile: the `leading` of a row, the face of a shortcut,
 * the corner of a summary card. Decorative: the text next to it says what it is.
 * `accent` for the one tile that stands for the main thing on screen; `neutral` for the rest.
 */
export function IconTile({
  icon,
  tone = 'neutral',
  size = 'sm',
  className,
}: {
  icon: IconName
  tone?: Tone
  size?: Size
  className?: string
}) {
  const sizes = SIZES[size]
  return (
    <span aria-hidden="true" className={cn('flex shrink-0 items-center justify-center', sizes.tile, TONES[tone], className)}>
      <Icon name={icon} className={sizes.icon} />
    </span>
  )
}
