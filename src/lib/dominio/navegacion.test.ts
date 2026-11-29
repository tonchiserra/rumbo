import { describe, expect, it } from 'vitest'
import { rutaSeccion, seccionActiva } from './navegacion'

describe('seccionActiva', () => {
  it.each([
    ['/totoras', ''],
    ['/totoras/', ''],
    ['/totoras/guardias', 'guardias'],
    ['/totoras/conductores', 'conductores'],
    ['/totoras/conductores/ana-perez', 'conductores'],
    ['/totoras/viajes', 'viajes'],
    ['/totoras/tarifas', 'tarifas'],
  ])('%s → "%s"', (ruta, esperada) => {
    expect(seccionActiva(ruta, 'totoras')).toBe(esperada)
  })

  it('devuelve null fuera de las secciones o de la localidad', () => {
    expect(seccionActiva('/totoras/otra-cosa', 'totoras')).toBeNull()
    expect(seccionActiva('/rosario/guardias', 'totoras')).toBeNull()
  })
})

describe('rutaSeccion', () => {
  it('arma la ruta de cada sección', () => {
    expect(rutaSeccion('totoras', '')).toBe('/totoras')
    expect(rutaSeccion('totoras', 'viajes')).toBe('/totoras/viajes')
  })
})
