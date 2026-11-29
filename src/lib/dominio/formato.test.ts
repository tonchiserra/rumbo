import { describe, expect, it } from 'vitest'
import { fechaLarga, formatearPrecio, horaCorta } from './formato'

const AR = 'America/Argentina/Buenos_Aires'

describe('formatearPrecio', () => {
  // es-AR separa "$" del número con un espacio duro (U+00A0).
  it.each([
    [15000, '$ 15.000'],
    [1234567, '$ 1.234.567'],
    [0, '$ 0'],
  ])('%i → %s', (pesos, esperado) => {
    expect(formatearPrecio(pesos)).toBe(esperado)
  })
})

describe('fechaLarga', () => {
  it('formatea día de la semana, número y mes en Argentina', () => {
    expect(fechaLarga(new Date('2026-11-12T10:00:00Z'), AR)).toBe('jueves 12 de noviembre')
  })
})

describe('horaCorta', () => {
  it('formatea en 24 h con la hora de Argentina', () => {
    expect(horaCorta(new Date('2026-11-12T10:00:00Z'), AR)).toBe('07:00')
  })

  it('la medianoche es 00:00', () => {
    expect(horaCorta(new Date('2026-11-12T03:00:00Z'), AR)).toBe('00:00')
  })
})
