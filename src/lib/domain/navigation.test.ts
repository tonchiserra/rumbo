import { describe, expect, it } from 'vitest'
import { activePanelSection, activeSection, activeTaxiTab, sectionPath } from './navigation'

describe('activeSection', () => {
  it.each([
    ['/totoras', 'home'],
    ['/totoras/', 'home'],
    ['/totoras/conductores', 'taxis'],
    ['/totoras/conductores/ana-perez', 'taxis'],
    ['/totoras/guardias', 'taxis'],
    ['/totoras/tarifas', 'taxis'],
    ['/totoras/pedir', 'taxis'],
    ['/totoras/pedir/60000000-0000-4000-8000-000000000001', 'taxis'],
    ['/totoras/colectivos', 'buses'],
    ['/totoras/viajes', 'rides'],
    ['/totoras/ajustes', 'settings'],
  ])('%s → "%s"', (path, expected) => {
    expect(activeSection(path, 'totoras')).toBe(expected)
  })

  it('returns null outside the sections or the town', () => {
    expect(activeSection('/totoras/otra-cosa', 'totoras')).toBeNull()
    expect(activeSection('/rosario/guardias', 'totoras')).toBeNull()
  })
})

describe('sectionPath', () => {
  it('opens each section on its page', () => {
    expect(sectionPath('totoras', 'home')).toBe('/totoras')
    expect(sectionPath('totoras', 'taxis')).toBe('/totoras/conductores')
    expect(sectionPath('totoras', 'buses')).toBe('/totoras/colectivos')
  })
})

describe('activeTaxiTab', () => {
  it('marks the Remises tab of a path, and nothing on its sub-pages or elsewhere', () => {
    expect(activeTaxiTab('/totoras/guardias', 'totoras')).toBe('guardias')
    expect(activeTaxiTab('/totoras/conductores', 'totoras')).toBe('conductores')
    expect(activeTaxiTab('/totoras/conductores/ana-perez', 'totoras')).toBe('conductores')
    expect(activeTaxiTab('/totoras/viajes', 'totoras')).toBeNull()
  })
})

describe('activePanelSection', () => {
  it.each([
    ['/panel', '/panel'],
    ['/panel/', '/panel'],
    ['/panel/pedidos', '/panel/pedidos'],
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
