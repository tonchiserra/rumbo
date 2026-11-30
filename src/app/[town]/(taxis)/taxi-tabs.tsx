'use client'

import { usePathname } from 'next/navigation'
import { NAV_LATERAL } from '@/components/page-transition'
import { TabNav } from '@/components/ui/tab-nav'
import { activeTaxiTab, TAXI_TABS } from '@/lib/domain/navigation'

/** Conductores · Guardias · Tarifas: the three pages of the Remises section. */
export function TaxiTabs({ town }: { town: string }) {
  const active = activeTaxiTab(usePathname(), town)
  const items = TAXI_TABS.map(({ segment, label }) => ({ key: segment, href: `/${town}/${segment}`, label }))
  return <TabNav label="Remises" items={items} active={active} indicatorName="taxi-tab-indicator" transitionTypes={NAV_LATERAL} />
}
