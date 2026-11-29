import { describe, expect, it } from 'vitest'
import { activeAdminSection, ADMIN_SECTIONS, pendingLabel } from './admin-navigation'

describe('activeAdminSection', () => {
  it('marks the section of the path and of the paths below it', () => {
    expect(ADMIN_SECTIONS.map((section) => section.label)).toEqual(['Conductores', 'Guardias', 'Tarifas'])
    expect(activeAdminSection('/admin/conductores')).toBe('/admin/conductores')
    expect(activeAdminSection('/admin/guardias')).toBe('/admin/guardias')
    expect(activeAdminSection('/admin/tarifas/otra')).toBe('/admin/tarifas')
  })

  it('does not mark anything outside the sections', () => {
    expect(activeAdminSection('/admin')).toBeNull()
    expect(activeAdminSection('/admin/conductoresx')).toBeNull()
    expect(activeAdminSection('/totoras/guardias')).toBeNull()
  })
})

describe('pendingLabel', () => {
  it('agrees with the number', () => {
    expect(pendingLabel(1)).toBe('pendiente')
    expect(pendingLabel(3)).toBe('pendientes')
  })
})
