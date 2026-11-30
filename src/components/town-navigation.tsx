'use client'

import { usePathname } from 'next/navigation'
import { BottomNavigation } from '@/components/bottom-navigation'
import type { NavIconName } from '@/components/nav-icon'
import { activeSection, type Section, SECTIONS, sectionPath } from '@/lib/domain/navigation'

const ICONS: Record<Section, NavIconName> = {
  home: 'house',
  taxis: 'car',
  buses: 'bus',
  rides: 'users',
  settings: 'settings',
}

/** Bottom navigation (a sidebar on desktop), within thumb reach (mobile first). */
export function TownNavigation({ town }: { town: string }) {
  const active = activeSection(usePathname(), town)
  const items = SECTIONS.map(({ key, label }) => ({ key, href: sectionPath(town, key), icon: ICONS[key], label }))
  return <BottomNavigation label="Secciones" items={items} active={active} />
}
