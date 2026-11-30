'use client'

import { usePathname } from 'next/navigation'
import { BottomNavigation } from '@/components/bottom-navigation'
import type { NavIconName } from '@/components/nav-icon'
import {
  activeAdminSection,
  ADMIN_SECTIONS,
  type AdminSectionPath,
  pendingLabel,
} from '@/lib/domain/admin-navigation'

const ICONS: Record<AdminSectionPath, NavIconName> = {
  '/admin/conductores': 'users',
  '/admin/guardias': 'calendar',
  '/admin/tarifas': 'banknote',
}

/** Bottom navigation (a sidebar on desktop) of the admin, within thumb reach. "Conductores" carries the pending signups counter. */
export function AdminNavigation({ pendingCount }: { pendingCount: number }) {
  const items = ADMIN_SECTIONS.map(({ path, label }) => ({
    key: path,
    href: path,
    icon: ICONS[path],
    label: (
      <span className="flex items-center gap-1">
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
      </span>
    ),
  }))
  return <BottomNavigation label="Administración" items={items} active={activeAdminSection(usePathname())} />
}
