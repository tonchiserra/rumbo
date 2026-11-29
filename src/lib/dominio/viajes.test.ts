import { describe, expect, it } from 'vitest'
import { agruparPorDia, opcionesLugares, textoLugares, viajesVigentes } from './viajes'

const AR = 'America/Argentina/Buenos_Aires'

describe('viajesVigentes', () => {
  it('descarta los que ya salieron y ordena por salida', () => {
    const viajes = [
      { id: 'tarde', saleAt: '2026-12-01T20:00:00Z' },
      { id: 'pasado', saleAt: '2026-12-01T10:00:00Z' },
      { id: 'temprano', saleAt: '2026-12-01T13:00:00Z' },
    ]
    expect(viajesVigentes(viajes, new Date('2026-12-01T12:00:00Z')).map((v) => v.id)).toEqual(['temprano', 'tarde'])
  })
})

describe('agruparPorDia', () => {
  it('agrupa por la fecha local de salida', () => {
    const viajes = [
      { id: 'a', saleAt: '2026-12-01T12:00:00Z' }, // 09:00 del 1/12 en Argentina
      { id: 'b', saleAt: '2026-12-02T01:00:00Z' }, // 22:00 del 1/12 en Argentina
      { id: 'c', saleAt: '2026-12-02T10:00:00Z' }, // 07:00 del 2/12
    ]
    expect(agruparPorDia(viajes, AR).map((g) => [g.fecha, g.viajes.map((v) => v.id)])).toEqual([
      ['2026-12-01', ['a', 'b']],
      ['2026-12-02', ['c']],
    ])
  })
})

describe('textoLugares', () => {
  it.each([
    [0, 'Completo'],
    [1, '1 lugar libre'],
    [3, '3 lugares libres'],
  ])('%i → %s', (libres, esperado) => {
    expect(textoLugares(libres)).toBe(esperado)
  })
})

describe('opcionesLugares', () => {
  it('ofrece de 1 a los lugares libres, con un máximo de 4', () => {
    expect(opcionesLugares(0)).toEqual([])
    expect(opcionesLugares(2)).toEqual([1, 2])
    expect(opcionesLugares(6)).toEqual([1, 2, 3, 4])
  })
})
