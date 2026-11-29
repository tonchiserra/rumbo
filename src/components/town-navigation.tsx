'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { activeSection, SECTIONS, sectionPath } from '@/lib/domain/navigation'

/** Bottom navigation, within thumb reach (mobile first). */
export function TownNavigation({ town }: { town: string }) {
  const active = activeSection(usePathname(), town)
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-black/10 bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {SECTIONS.map(({ segment, label }) => (
          <li key={segment || 'home'}>
            <Link
              href={sectionPath(town, segment)}
              aria-current={active === segment ? 'page' : undefined}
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
