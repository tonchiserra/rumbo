import Link from 'next/link'
import type { ComponentProps } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { cn } from './cn'
import { STATE_LAYER } from './state-layer'

export type IconButtonVariant = 'secondary' | 'dark' | 'primary' | 'soft' | 'neutral' | 'ghost'

// `before:bg-*` is the tint of the state layer. `soft` and `neutral` are the quiet ones for a list
// where the same action repeats on every row (they sit on white cards without a shadow).
const VARIANTS: Record<IconButtonVariant, string> = {
  secondary: 'bg-surface text-foreground shadow-row before:bg-foreground',
  dark: 'bg-foreground text-surface before:bg-surface',
  primary: 'bg-accent text-white before:bg-black',
  soft: 'bg-accent-soft text-accent-ink before:bg-accent-ink',
  neutral: 'bg-background text-foreground before:bg-foreground',
  ghost: 'text-foreground before:bg-foreground',
}

function styles(variant: IconButtonVariant, className?: string) {
  return cn(
    'inline-flex size-11 shrink-0 items-center justify-center rounded-full',
    'transition-[scale,opacity] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-90 disabled:pointer-events-none disabled:opacity-50',
    STATE_LAYER,
    VARIANTS[variant],
    className,
  )
}

type Common = {
  icon: IconName
  /** Accessible name: required, the icon says nothing to a screen reader. */
  label: string
  variant?: IconButtonVariant
}

/** Round, icon-only button (44 × 44). */
export function IconButton({
  icon,
  label,
  variant = 'secondary',
  className,
  type = 'button',
  ...props
}: Common & Omit<ComponentProps<'button'>, 'children' | 'aria-label'>) {
  return (
    <button {...props} type={type} aria-label={label} className={styles(variant, className)}>
      <Icon name={icon} />
    </button>
  )
}

/** The same look for navigation: back arrows, "close" links. */
export function IconLink({
  icon,
  label,
  variant = 'secondary',
  className,
  ...props
}: Common & Omit<ComponentProps<typeof Link>, 'children' | 'aria-label'>) {
  return (
    <Link {...props} aria-label={label} className={styles(variant, className)}>
      <Icon name={icon} />
    </Link>
  )
}

/** The same look for a plain <a>: tel:, WhatsApp and other external links. */
export function IconAnchor({
  icon,
  label,
  variant = 'secondary',
  className,
  ...props
}: Common & Omit<ComponentProps<'a'>, 'children' | 'aria-label'>) {
  return (
    <a {...props} aria-label={label} className={styles(variant, className)}>
      <Icon name={icon} />
    </a>
  )
}
