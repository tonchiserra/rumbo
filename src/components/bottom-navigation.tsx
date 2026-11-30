'use client'

import Link from 'next/link'
import { type ReactNode, startTransition, useOptimistic } from 'react'
import {
  NAV_CLASS,
  NAV_ITEM_CLASS,
  NAV_LINK_CLASS,
  NAV_LIST_CLASS,
  NavIcon,
  NavIndicator,
  type NavIconName,
} from '@/components/nav-icon'
import { NAV_LATERAL } from '@/components/page-transition'

export type NavItem<Key extends string> = {
  key: Key
  href: string
  icon: NavIconName
  /** Visible text; it is also the link's accessible name. */
  label: ReactNode
}

/**
 * The bottom bar (a sidebar on desktop) shared by the town site, the dashboard and the admin.
 * The tapped tab turns active at once (optimistic `aria-current`), while the indicator follows the
 * committed route, so it slides in the same transition as the page.
 */
export function BottomNavigation<Key extends string>({
  label,
  items,
  active,
}: {
  label: string
  items: readonly NavItem<Key>[]
  active: Key | null
}) {
  const [shown, setShown] = useOptimistic(active)
  return (
    <nav aria-label={label} className={NAV_CLASS}>
      <ul className={NAV_LIST_CLASS}>
        {items.map((item) => (
          <li key={item.href} className={NAV_ITEM_CLASS}>
            <Link
              href={item.href}
              transitionTypes={NAV_LATERAL}
              aria-current={shown === item.key ? 'page' : undefined}
              onNavigate={() => startTransition(() => setShown(item.key))}
              className={NAV_LINK_CLASS}
            >
              {active === item.key ? <NavIndicator /> : null}
              <NavIcon name={item.icon} />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
