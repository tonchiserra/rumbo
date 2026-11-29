import { describe, expect, it } from 'vitest'
import { activeSection, sectionPath } from './navigation'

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
