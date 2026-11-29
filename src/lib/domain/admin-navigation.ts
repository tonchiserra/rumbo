/** Bottom navigation of the admin. The paths are user-visible URLs, so they stay in Spanish. */
export const ADMIN_SECTIONS = [
  { path: '/admin/conductores', label: 'Conductores' },
  { path: '/admin/guardias', label: 'Guardias' },
  { path: '/admin/tarifas', label: 'Tarifas' },
] as const

export type AdminSectionPath = (typeof ADMIN_SECTIONS)[number]['path']

export function activeAdminSection(pathname: string): AdminSectionPath | null {
  return ADMIN_SECTIONS.find(({ path }) => pathname === path || pathname.startsWith(`${path}/`))?.path ?? null
}

export function pendingLabel(count: number): 'pendiente' | 'pendientes' {
  return count === 1 ? 'pendiente' : 'pendientes'
}
