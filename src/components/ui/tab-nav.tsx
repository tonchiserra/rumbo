'use client'

import Link from 'next/link'
import { startTransition, useOptimistic, ViewTransition } from 'react'
import { cn } from './cn'

export type TabNavItem<Key extends string> = { key: Key; href: string; label: string }

/**
 * Tabs that are links (sub-sections of a page, or two views in the URL), with an underline that
 * slides to the new tab: a shared view transition named `indicatorName` (unique per page). The tapped
 * tab turns active at once (optimistic `aria-current`); the underline follows the committed route.
 * An underline, not a pill: during the slide it is drawn above the labels, so it must not cover them.
 */
export function TabNav<Key extends string>({
  label,
  items,
  active,
  indicatorName,
  transitionTypes,
  scroll,
  className,
}: {
  /** Accessible name of the <nav>. */
  label: string
  items: readonly TabNavItem<Key>[]
  active: Key | null
  indicatorName: string
  transitionTypes?: string[]
  /** `false` keeps the scroll position (tabs that only change the search params). */
  scroll?: boolean
  className?: string
}) {
  const [shown, setShown] = useOptimistic(active)
  return (
    <nav aria-label={label} className={cn('border-b border-line', className)}>
      <ul className="flex gap-1">
        {items.map((item) => (
          <li key={item.key} className="min-w-0">
            <Link
              href={item.href}
              scroll={scroll}
              transitionTypes={transitionTypes}
              aria-current={shown === item.key ? 'page' : undefined}
              onNavigate={() => startTransition(() => setShown(item.key))}
              className="relative flex h-11 items-center px-3 text-sm font-medium whitespace-nowrap text-muted transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-95 aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
            >
              {item.label}
              {active === item.key ? (
                <ViewTransition name={indicatorName} share="nav-indicator" default="none">
                  <span aria-hidden="true" className="absolute inset-x-3 -bottom-px h-[3px] rounded-full bg-brand" />
                </ViewTransition>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
