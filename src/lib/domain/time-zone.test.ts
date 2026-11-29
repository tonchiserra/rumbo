import { describe, expect, it } from 'vitest'
import {
  aFechaIso,
  desdeFechaIso,
  instanteDesdeLocal,
  offsetMinutos,
  partesLocales,
  sumarDias,
} from './zona-horaria'

const AR = 'America/Argentina/Buenos_Aires'

describe('partesLocales', () => {
  it('convierte un instante UTC a la hora de Argentina', () => {
    expect(partesLocales(new Date('2026-11-29T02:30:00Z'), AR)).toEqual({
      anio: 2026,
      mes: 11,
      dia: 28,
      hora: 23,
      minuto: 30,
    })
  })

  it('usa 0 y no 24 para la medianoche', () => {
    expect(partesLocales(new Date('2026-11-30T03:00:00Z'), AR)).toEqual({
      anio: 2026,
      mes: 11,
      dia: 30,
      hora: 0,
      minuto: 0,
    })
  })
})

describe('offsetMinutos', () => {
  it('Argentina está en UTC-3', () => {
    expect(offsetMinutos(new Date('2026-11-29T12:00:00Z'), AR)).toBe(-180)
  })

  it('UTC devuelve 0', () => {
    expect(offsetMinutos(new Date('2026-11-29T12:00:00Z'), 'UTC')).toBe(0)
  })
})

describe('fechas ISO', () => {
  it('formatea con ceros a la izquierda', () => {
    expect(aFechaIso({ anio: 2026, mes: 3, dia: 5 })).toBe('2026-03-05')
  })

  it('parsea una fecha ISO', () => {
    expect(desdeFechaIso('2026-03-05')).toEqual({ anio: 2026, mes: 3, dia: 5 })
  })

  it('rechaza formatos inválidos', () => {
    expect(() => desdeFechaIso('29/11/2026')).toThrow('Fecha inválida')
  })

  it.each([
    ['2026-11-30', 1, '2026-12-01'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-03-01', -1, '2026-02-28'],
  ] as const)('sumarDias(%s, %i) = %s', (fecha, dias, esperado) => {
    expect(sumarDias(fecha, dias)).toBe(esperado)
  })
})

describe('instanteDesdeLocal', () => {
  it('las 22:00 en Argentina son la 01:00 UTC del día siguiente', () => {
    expect(instanteDesdeLocal('2026-11-29', 22 * 60, AR).toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('las 06:00 en Argentina son las 09:00 UTC', () => {
    expect(instanteDesdeLocal('2026-11-29', 6 * 60, AR).toISOString()).toBe('2026-11-29T09:00:00.000Z')
  })

  it('funciona en zonas con horario de verano', () => {
    // Madrid en julio está en UTC+2.
    expect(instanteDesdeLocal('2026-07-01', 12 * 60, 'Europe/Madrid').toISOString()).toBe('2026-07-01T10:00:00.000Z')
  })
})
