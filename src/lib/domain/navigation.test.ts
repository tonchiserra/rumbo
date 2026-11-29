import { describe, expect, it } from 'vitest'
import { activePanelSection, activeSection, sectionPath } from './navigation'

describe('activeSection', () => {
  it.each([
    ['/totoras', ''],
    ['/totoras/', ''],
    ['/totoras/guardias', 'guardias'],
    ['/totoras/conductores', 'conductores'],
    ['/totoras/conductores/ana-perez', 'conductores'],
    ['/totoras/viajes', 'viajes'],
    ['/totoras/tarifas', 'tarifas'],
  ])('%s → "%s"', (path, expected) => {
    expect(activeSection(path, 'totoras')).toBe(expected)
  })

  it('returns null outside the sections or the town', () => {
    expect(activeSection('/totoras/otra-cosa', 'totoras')).toBeNull()
    expect(activeSection('/rosario/guardias', 'totoras')).toBeNull()
  })
})

describe('sectionPath', () => {
  it('builds the path of each section', () => {
    expect(sectionPath('totoras', '')).toBe('/totoras')
    expect(sectionPath('totoras', 'viajes')).toBe('/totoras/viajes')
  })
})

describe('activePanelSection', () => {
  it.each([
    ['/panel', '/panel'],
    ['/panel/', '/panel'],
    ['/panel/perfil', '/panel/perfil'],
    ['/panel/viajes', '/panel/viajes'],
    ['/panel/guardias', '/panel/guardias'],
  ])('%s → %s', (path, expected) => {
    expect(activePanelSection(path)).toBe(expected)
  })

  it('outside the dashboard there is no active section', () => {
    expect(activePanelSection('/totoras')).toBeNull()
    expect(activePanelSection('/panelito')).toBeNull()
  })
})
