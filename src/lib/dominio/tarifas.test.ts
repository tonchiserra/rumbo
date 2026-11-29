import { describe, expect, it } from 'vitest'
import { antiguedadTarifa, resolverTarifas, type Tarifa } from './tarifas'

describe('antiguedadTarifa', () => {
  const ahora = new Date('2026-11-29T12:00:00Z')

  it('una tarifa actualizada hoy tiene 0 días', () => {
    expect(antiguedadTarifa('2026-11-29T08:00:00Z', ahora)).toEqual({ dias: 0, desactualizada: false })
  })

  it('con 60 días todavía no está desactualizada', () => {
    expect(antiguedadTarifa('2026-09-30T12:00:00Z', ahora)).toEqual({ dias: 60, desactualizada: false })
  })

  it('con 61 días está desactualizada', () => {
    expect(antiguedadTarifa('2026-09-29T12:00:00Z', ahora)).toEqual({ dias: 61, desactualizada: true })
  })

  it('una fecha futura cuenta como 0 días', () => {
    expect(antiguedadTarifa('2026-12-01T12:00:00Z', ahora)).toEqual({ dias: 0, desactualizada: false })
  })

  it('rechaza fechas inválidas', () => {
    expect(() => antiguedadTarifa('ayer', ahora)).toThrow('Fecha de actualización inválida')
  })
})

describe('resolverTarifas', () => {
  const base: Tarifa[] = [
    { destinoId: 'rosario', conductorId: null, precio: 45000, actualizadoAt: '2026-11-01T00:00:00Z' },
    { destinoId: 'aeropuerto', conductorId: null, precio: 55000, actualizadoAt: '2026-11-01T00:00:00Z' },
  ]
  const propias: Tarifa[] = [
    { destinoId: 'rosario', conductorId: 'ana', precio: 48000, actualizadoAt: '2026-11-20T00:00:00Z' },
  ]

  it('usa la tarifa propia, si no la base marcada como referencia, y si no ninguna', () => {
    expect(resolverTarifas(['rosario', 'aeropuerto', 'canada'], propias, base)).toEqual([
      { destinoId: 'rosario', tarifa: propias[0], esReferencia: false },
      { destinoId: 'aeropuerto', tarifa: base[1], esReferencia: true },
      { destinoId: 'canada', tarifa: null, esReferencia: false },
    ])
  })

  it('ignora como base las filas que tienen conductor', () => {
    const baseConError: Tarifa[] = [{ destinoId: 'rosario', conductorId: 'beto', precio: 1, actualizadoAt: '2026-11-01T00:00:00Z' }]
    expect(resolverTarifas(['rosario'], [], baseConError)).toEqual([{ destinoId: 'rosario', tarifa: null, esReferencia: false }])
  })
})
