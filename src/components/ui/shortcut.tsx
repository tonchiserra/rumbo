import Link from 'next/link'
import type { ComponentProps } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { cn } from './cn'

/**
 * A quick way into a section (the home page "Accesos directos"): a large icon tile with a short label
 * below, one or two words. Put four in a row: `<ul className="grid grid-cols-4 gap-3">`.
 * The whole thing is the link; the tile tints on hover and the link settles on press.
 */
export function ShortcutLink({
  icon,
  label,
  className,
  ...props
}: { icon: IconName; label: string } & Omit<ComponentProps<typeof Link>, 'children'>) {
  return (
    <Link
      {...props}
      className={cn(
        'group flex flex-col items-center gap-2 text-center text-xs font-semibold',
        'transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-95',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative isolate flex h-16 w-full items-center justify-center rounded-2xl bg-surface text-foreground shadow-row',
          'before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-foreground before:opacity-0',
          'before:transition-opacity before:duration-200 before:ease-snappy group-hover:before:opacity-[0.06] group-active:before:opacity-[0.12]',
        )}
      >
        <Icon name={icon} className="size-7" />
      </span>
      <span className="leading-tight">{label}</span>
    </Link>
  )
}
