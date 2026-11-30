import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from './cn'
import { STATE_LAYER } from './state-layer'

const BASE = 'inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap'

/** Press feedback and hover/press tint (`before:bg-*` sets its color) of the chips that do something. */
const INTERACTIVE = cn('transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-95', STATE_LAYER)

const IDLE = 'bg-surface text-foreground shadow-row before:bg-foreground'
const SELECTED = 'bg-foreground font-semibold text-surface shadow-none before:bg-surface'

/** A static tag (a driver's services). */
export function Chip({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn(BASE, 'bg-surface text-foreground shadow-row', className)}>{children}</span>
}

/**
 * A filter option that navigates (`?servicio=…`). `current` marks it with aria-current="page", which
 * is also what styles it. Wrap a group in <nav aria-label> with a <ul>.
 */
export function ChipLink({ current = false, className, ...props }: { current?: boolean } & ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      aria-current={current ? 'page' : undefined}
      className={cn(
        BASE,
        INTERACTIVE,
        IDLE,
        'aria-[current=page]:bg-foreground aria-[current=page]:font-semibold aria-[current=page]:text-surface aria-[current=page]:shadow-none aria-[current=page]:before:bg-surface',
        className,
      )}
    />
  )
}

/** A toggle chip inside a form or client state (aria-pressed). */
export function ChipButton({ pressed, className, type = 'button', ...props }: { pressed: boolean } & ComponentProps<'button'>) {
  return <button {...props} type={type} aria-pressed={pressed} className={cn(BASE, INTERACTIVE, pressed ? SELECTED : IDLE, className)} />
}
