'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { activePanelSection, PANEL_SECTIONS } from '@/lib/domain/navigation'

/** Bottom navigation of the dashboard, within thumb reach (mobile first). */
export function PanelNavigation() {
  const active = activePanelSection(usePathname())
  return (
    <nav
      aria-label="Panel"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-black/10 bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {PANEL_SECTIONS.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={active === href ? 'page' : undefined}
              className="flex h-16 items-center justify-center text-sm aria-[current=page]:font-semibold aria-[current=page]:text-accent"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
