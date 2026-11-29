/** Bottom navigation sections. `segment` is the user-visible URL segment, so it stays in Spanish. */
export const SECTIONS = [
  { segment: '', label: 'Inicio' },
  { segment: 'guardias', label: 'Guardias' },
  { segment: 'conductores', label: 'Conductores' },
  { segment: 'viajes', label: 'Viajes' },
  { segment: 'tarifas', label: 'Tarifas' },
] as const

export type Section = (typeof SECTIONS)[number]['segment']

export function sectionPath(town: string, section: Section): string {
  return section ? `/${town}/${section}` : `/${town}`
}

/** Bottom navigation section for a path. A driver profile counts as "conductores". */
export function activeSection(path: string, town: string): Section | null {
  const parts = path.split('/').filter((part) => part.length > 0)
  if (parts[0] !== town) return null
  const segment = parts[1] ?? ''
  return SECTIONS.find((section) => section.segment === segment)?.segment ?? null
}

/** Driver dashboard sections (bottom navigation of /panel). The hrefs are user-visible, in Spanish. */
export const PANEL_SECTIONS = [
  { href: '/panel', label: 'Estado' },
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
