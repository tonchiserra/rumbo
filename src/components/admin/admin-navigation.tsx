'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { activeAdminSection, ADMIN_SECTIONS, pendingLabel } from '@/lib/domain/admin-navigation'

/** Bottom navigation of the admin, within thumb reach. "Conductores" carries the pending signups counter. */
export function AdminNavigation({ pendingCount }: { pendingCount: number }) {
  const active = activeAdminSection(usePathname())
  return (
    <nav
      aria-label="Administración"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-black/10 bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {ADMIN_SECTIONS.map(({ path, label }) => (
          <li key={path}>
            <Link
              href={path}
              aria-current={active === path ? 'page' : undefined}
              className="flex h-16 items-center justify-center gap-1.5 text-sm aria-[current=page]:font-semibold aria-[current=page]:text-accent"
            >
              {label}
              {path === '/admin/conductores' && pendingCount > 0 ? (
                <>
                  {' '}
                  <span className="rounded-full bg-accent px-1.5 text-xs font-semibold text-white">
                    {pendingCount}
                    <span className="sr-only"> {pendingLabel(pendingCount)}</span>
                  </span>
                </>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
