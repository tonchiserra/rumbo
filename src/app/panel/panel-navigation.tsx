'use client'

import { usePathname } from 'next/navigation'
import { BottomNavigation } from '@/components/bottom-navigation'
import type { NavIconName } from '@/components/nav-icon'
import { activePanelSection, type PanelSection, PANEL_SECTIONS } from '@/lib/domain/navigation'

const ICONS: Record<PanelSection, NavIconName> = {
  '/panel': 'clock',
  '/panel/pedidos': 'bell',
  '/panel/perfil': 'user',
  '/panel/tarifas': 'banknote',
  '/panel/viajes': 'car',
  '/panel/guardias': 'calendar',
}

const ITEMS = PANEL_SECTIONS.map(({ href, label }) => ({ key: href, href, icon: ICONS[href], label }))

/** Bottom navigation (a sidebar on desktop) of the dashboard, within thumb reach (mobile first). */
export function PanelNavigation() {
  return <BottomNavigation label="Panel" items={ITEMS} active={activePanelSection(usePathname())} />
}
