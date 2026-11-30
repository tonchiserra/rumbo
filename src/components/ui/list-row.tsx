import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { Icon } from '@/components/icon'
import { cn } from './cn'
import { STATE_LAYER } from './state-layer'

type Slots = {
  /** Avatar, icon tile… */
  leading?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** Price, badge… shown before the chevron. */
  trailing?: ReactNode
}

function Body({ leading, title, description, trailing, chevron }: Slots & { chevron: boolean }) {
  return (
    <>
      {leading ? <span className="shrink-0">{leading}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-semibold">{title}</span>
        {description ? <span className="text-sm text-muted">{description}</span> : null}
      </span>
      {trailing ? <span className="shrink-0 text-right">{trailing}</span> : null}
      {chevron ? (
        <Icon
          name="chevronRight"
          className="size-5 shrink-0 text-muted transition-[translate] duration-200 ease-snappy motion-safe:group-hover:translate-x-0.5"
        />
      ) : null}
    </>
  )
}

const ROW = 'flex min-h-16 items-center gap-4 rounded-2xl bg-surface px-4 py-3 shadow-row'

/** A row that navigates: menus, short lists. The chevron nudges on hover. */
export function ListRowLink({ leading, title, description, trailing, className, ...props }: Slots & ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={cn(ROW, 'group transition-[scale] duration-150 ease-snappy motion-safe:active:scale-[0.99]', className)}
    >
      <Body leading={leading} title={title} description={description} trailing={trailing} chevron />
    </Link>
  )
}

/**
 * A row that does something in place (share, copy) instead of navigating: a real <button>, no chevron.
 * Same press feedback and hover tint as the buttons.
 */
export function ListRowButton({
  leading,
  title,
  description,
  trailing,
  className,
  type = 'button',
  ...props
}: Slots & Omit<ComponentProps<'button'>, 'title' | 'children'>) {
  return (
    <button
      {...props}
      type={type}
      className={cn(
        ROW,
        'w-full text-left transition-[scale] duration-150 ease-snappy before:bg-foreground motion-safe:active:scale-[0.99]',
        STATE_LAYER,
        className,
      )}
    >
      <Body leading={leading} title={title} description={description} trailing={trailing} chevron={false} />
    </button>
  )
}

/** The same layout without navigation (an item inside a <ul>: pass `as="li"` semantics via the parent). */
export function ListRow({ leading, title, description, trailing, className }: Slots & { className?: string }) {
  return (
    <div className={cn(ROW, className)}>
      <Body leading={leading} title={title} description={description} trailing={trailing} chevron={false} />
    </div>
  )
}
