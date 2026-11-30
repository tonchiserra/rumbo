import Link from 'next/link'
import type { ComponentProps, ElementType, ReactNode } from 'react'
import { cn } from './cn'

type Padding = 'none' | 'sm' | 'md'
type Elevation = 'row' | 'card'
/** `accent`: the one item that is "now" in a list (today in the duty calendar). */
type Tone = 'surface' | 'accent'

const PADDING: Record<Padding, string> = { none: '', sm: 'p-4', md: 'p-5' }
const ELEVATION: Record<Elevation, string> = { row: 'rounded-2xl shadow-row', card: 'rounded-3xl shadow-card' }
const TONE: Record<Tone, string> = { surface: 'bg-surface', accent: 'bg-accent-soft' }

type StyleOptions = { padding?: Padding; elevation?: Elevation; tone?: Tone; className?: string }

/** Card classes: white (or soft orange) surface, large radius, soft shadow (never a border). */
export function cardStyles({ padding = 'md', elevation = 'card', tone = 'surface', className }: StyleOptions = {}) {
  return cn(TONE[tone], ELEVATION[elevation], PADDING[padding], className)
}

/** Hover lift and press feedback of a card that is a link. Transform only (spec 10.3). */
const INTERACTIVE =
  'block transition-[translate,scale] duration-200 ease-snappy motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.99]'

/**
 * A static surface. `as` picks the element: `article` for a self-contained item (a ride, a driver),
 * `section` with a heading, `li` inside a list. Defaults to `div`.
 */
export function Card<T extends ElementType = 'div'>({
  as,
  padding,
  elevation,
  tone,
  className,
  children,
  ...props
}: StyleOptions & { as?: T; children: ReactNode } & Omit<ComponentProps<T>, 'as' | 'className' | 'children'>) {
  const Element: ElementType = as ?? 'div'
  return (
    <Element {...props} className={cardStyles({ padding, elevation, tone, className })}>
      {children}
    </Element>
  )
}

/** A whole card that navigates (directory items). Lifts on hover, settles on press. */
export function CardLink({ padding, elevation, tone, className, ...props }: StyleOptions & ComponentProps<typeof Link>) {
  return <Link {...props} className={cardStyles({ padding, elevation, tone, className: cn(INTERACTIVE, className) })} />
}
