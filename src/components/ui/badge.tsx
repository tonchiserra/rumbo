import type { ReactNode } from 'react'
import { cn } from './cn'

export type BadgeTone = 'neutral' | 'positive' | 'warning' | 'info' | 'accent'

// Text colors keep 4.5:1 on their own background, in both themes.
const TONES: Record<BadgeTone, { badge: string; dot: string }> = {
  neutral: { badge: 'bg-background text-muted', dot: 'bg-muted' },
  positive: { badge: 'bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-300', dot: 'bg-green-600 dark:bg-green-400' },
  warning: { badge: 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200', dot: 'bg-amber-500' },
  info: { badge: 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200', dot: 'bg-indigo-500 dark:bg-indigo-400' },
  accent: { badge: 'bg-accent-soft text-accent-ink', dot: 'bg-brand' },
}

/**
 * Small status pill: "De guardia ahora", "Pendiente", "Ahora". The tone is never the only cue: the
 * text says the status. `live` makes the dot breathe (something happening right now).
 */
export function Badge({
  tone = 'neutral',
  dot = false,
  live = false,
  size = 'sm',
  className,
  children,
}: {
  tone?: BadgeTone
  dot?: boolean
  live?: boolean
  size?: 'xs' | 'sm'
  className?: string
  children: ReactNode
}) {
  const colors = TONES[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 self-start rounded-full font-semibold whitespace-nowrap',
        size === 'xs' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs',
        colors.badge,
        className,
      )}
    >
      {dot || live ? (
        <span aria-hidden="true" className="relative flex size-1.5">
          {live ? (
            <span className={cn('absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping', colors.dot)} />
          ) : null}
          <span className={cn('relative size-1.5 rounded-full', colors.dot)} />
        </span>
      ) : null}
      {children}
    </span>
  )
}
