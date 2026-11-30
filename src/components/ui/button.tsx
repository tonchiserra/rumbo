import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { cn } from './cn'
import { Spinner } from './spinner'
import { STATE_LAYER } from './state-layer'

export type ButtonVariant = 'primary' | 'dark' | 'secondary' | 'soft' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

type StyleOptions = { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string }

const BASE =
  'inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap ' +
  // Press feedback (spec 10.3, transform only): it settles in 100 ms and springs back in 200 ms.
  'transition-[scale,opacity] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-[0.97] ' +
  STATE_LAYER +
  ' disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50'

// `before:bg-*` is the tint of the state layer: darker on light fills, lighter on dark ones.
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white shadow-accent before:bg-black disabled:shadow-none',
  dark: 'bg-foreground text-surface before:bg-surface',
  secondary: 'bg-surface text-foreground shadow-row before:bg-foreground',
  soft: 'bg-accent-soft text-accent-ink before:bg-accent-ink',
  ghost: 'text-accent-ink before:bg-accent-ink',
  danger: 'border-2 border-red-700 bg-surface text-red-700 before:bg-red-700 dark:border-red-400 dark:text-red-400 dark:before:bg-red-400',
}

// Every size keeps the 44 px touch target.
const SIZES: Record<ButtonSize, string> = {
  sm: 'h-11 px-4 text-sm',
  md: 'h-12 px-5 text-base',
  lg: 'h-14 px-6 text-base',
}

const ICON_SIZES: Record<ButtonSize, string> = { sm: 'size-4', md: 'size-5', lg: 'size-5' }

/** The button classes, for the rare element that is not a Button, ButtonLink or ButtonAnchor (a file input). */
export function buttonStyles({ variant = 'primary', size = 'md', fullWidth = false, className }: StyleOptions = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className)
}

type ContentProps = {
  /** Icon before the label. */
  icon?: IconName
  /** Icon after the label (an arrow for "next"). */
  iconEnd?: IconName
  children: ReactNode
}

function Content({ icon, iconEnd, loading, size, children }: ContentProps & { loading?: boolean; size: ButtonSize }) {
  const iconClass = ICON_SIZES[size]
  return (
    <>
      {loading ? <Spinner className={iconClass} /> : icon ? <Icon name={icon} className={iconClass} /> : null}
      {children}
      {iconEnd ? <Icon name={iconEnd} className={iconClass} /> : null}
    </>
  )
}

type ButtonProps = ComponentProps<'button'> &
  StyleOptions &
  ContentProps & {
    /** Shows a spinner, sets aria-busy and disables the button. Pass the pending label as children. */
    loading?: boolean
  }

/** A real <button>. `type` defaults to "button" so it never submits a form by accident. */
export function Button({
  variant,
  size = 'md',
  fullWidth,
  className,
  icon,
  iconEnd,
  loading = false,
  disabled,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, size, fullWidth, className })}
    >
      <Content icon={icon} iconEnd={iconEnd} loading={loading} size={size}>
        {children}
      </Content>
    </button>
  )
}

type ButtonLinkProps = ComponentProps<typeof Link> & StyleOptions & ContentProps

/** Navigation that looks like a button: a Next.js <Link> (prefetch, transitionTypes…). */
export function ButtonLink({ variant, size = 'md', fullWidth, className, icon, iconEnd, children, ...props }: ButtonLinkProps) {
  return (
    <Link {...props} className={buttonStyles({ variant, size, fullWidth, className })}>
      <Content icon={icon} iconEnd={iconEnd} size={size}>
        {children}
      </Content>
    </Link>
  )
}

type ButtonAnchorProps = ComponentProps<'a'> & StyleOptions & ContentProps

/** A plain <a> that looks like a button: tel:, WhatsApp and other external links. */
export function ButtonAnchor({ variant, size = 'md', fullWidth, className, icon, iconEnd, children, ...props }: ButtonAnchorProps) {
  return (
    <a {...props} className={buttonStyles({ variant, size, fullWidth, className })}>
      <Content icon={icon} iconEnd={iconEnd} size={size}>
        {children}
      </Content>
    </a>
  )
}
