/**
 * Bottom navigation sections of a town: the home page, one per way to get around, and the settings
 * last. `segment` is the user-visible URL segment the section opens (Spanish); `also` lists the other
 * segments that belong to it (Remises groups the drivers directory, the duty shifts and the fares).
 */
export const SECTIONS = [
  { key: 'home', segment: '', label: 'Inicio', also: [] },
  { key: 'taxis', segment: 'conductores', label: 'Remises', also: ['guardias', 'tarifas', 'pedir'] },
  { key: 'buses', segment: 'colectivos', label: 'Colectivos', also: [] },
  { key: 'rides', segment: 'viajes', label: 'Viajes', also: [] },
  { key: 'settings', segment: 'ajustes', label: 'Ajustes', also: [] },
] as const

export type Section = (typeof SECTIONS)[number]['key']

function townSegment(path: string, town: string): string | null {
  const parts = path.split('/').filter((part) => part.length > 0)
  if (parts[0] !== town) return null
  return parts[1] ?? ''
}

export function sectionPath(town: string, section: Section): string {
  const segment = SECTIONS.find((item) => item.key === section)?.segment ?? ''
  return segment ? `/${town}/${segment}` : `/${town}`
}

/** Bottom navigation section for a path. A driver profile counts as "Remises". */
export function activeSection(path: string, town: string): Section | null {
  const segment = townSegment(path, town)
  if (segment === null) return null
  return (
    SECTIONS.find((section) => section.segment === segment || (section.also as readonly string[]).includes(segment))?.key ?? null
  )
}

/** The tabs on top of the Remises pages. */
export const TAXI_TABS = [
  { segment: 'conductores', label: 'Conductores' },
  { segment: 'guardias', label: 'Guardias' },
  { segment: 'tarifas', label: 'Tarifas' },
] as const

export type TaxiTab = (typeof TAXI_TABS)[number]['segment']

export function activeTaxiTab(path: string, town: string): TaxiTab | null {
  const segment = townSegment(path, town)
  return TAXI_TABS.find((tab) => tab.segment === segment)?.segment ?? null
}

/** Driver dashboard sections (bottom navigation of /panel). The hrefs are user-visible, in Spanish. */
export const PANEL_SECTIONS = [
  { href: '/panel', label: 'Estado' },
  { href: '/panel/pedidos', label: 'Pedidos' },
  { href: '/panel/perfil', label: 'Perfil' },
  { href: '/panel/tarifas', label: 'Tarifas' },
  { href: '/panel/viajes', label: 'Viajes' },
  { href: '/panel/guardias', label: 'Guardias' },
] as const

export type PanelSection = (typeof PANEL_SECTIONS)[number]['href']

export function activePanelSection(path: string): PanelSection | null {
  const clean = path.replace(/\/+$/, '')
  if (clean === '/panel') return '/panel'
  return (
    PANEL_SECTIONS.find(
      (section) => section.href !== '/panel' && (clean === section.href || clean.startsWith(`${section.href}/`)),
    )?.href ?? null
  )
}
