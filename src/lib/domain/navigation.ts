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
