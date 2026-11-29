import { describe, expect, it } from 'vitest'
import { capitalizar, fechaLarga, formatearPrecio, horaCorta, iniciales, textoAntiguedad, textoVehiculo } from './formato'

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

describe('textoAntiguedad', () => {
  it.each([
    [0, 'Actualizado hoy'],
    [1, 'Actualizado ayer'],
    [12, 'Actualizado hace 12 días'],
  ])('%i días → %s', (dias, esperado) => {
    expect(textoAntiguedad(dias)).toBe(esperado)
  })
})

describe('textoVehiculo', () => {
  it('une marca y modelo, color y lugares', () => {
    expect(textoVehiculo({ marca: 'Toyota', modelo: 'Etios', color: 'Gris', lugares: 4 })).toBe('Toyota Etios · Gris · 4 lugares')
  })

  it('omite lo que falta y usa singular para un lugar', () => {
    expect(textoVehiculo({ marca: null, modelo: 'Spin', color: null, lugares: 1 })).toBe('Spin · 1 lugar')
  })

  it('devuelve null si no hay datos', () => {
    expect(textoVehiculo({ marca: null, modelo: null, color: null, lugares: null })).toBeNull()
  })
})

describe('iniciales', () => {
  it.each([
    ['Ana Pérez', 'AP'],
    ['  ana   maría pérez ', 'AP'],
    ['Bruno', 'B'],
    ['', ''],
  ])('%s → %s', (nombre, esperado) => {
    expect(iniciales(nombre)).toBe(esperado)
  })
})

describe('capitalizar', () => {
  it('pasa a mayúscula solo la primera letra', () => {
    expect(capitalizar('jueves 12 de noviembre')).toBe('Jueves 12 de noviembre')
    expect(capitalizar('')).toBe('')
  })
})
