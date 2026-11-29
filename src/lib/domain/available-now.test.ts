import { describe, expect, it } from 'vitest'
import { aplicarCambio, idsVigentes, interpretarEvento, mapaDesde, msHastaProximoVencimiento } from './disponibles'

const A = '2026-12-01T15:00:00.000Z'
const B = '2026-12-01T17:00:00.000Z'
const MEDIODIA = Date.parse('2026-12-01T14:00:00.000Z')

describe('mapaDesde', () => {
  it('arma conductorId → hasta', () => {
    expect(mapaDesde([{ conductorId: 'c1', hasta: A }])).toEqual({ c1: A })
  })
})

describe('interpretarEvento', () => {
  it('un INSERT o un UPDATE es un alta con su "hasta"', () => {
    expect(interpretarEvento({ eventType: 'INSERT', new: { conductor_id: 'c1', hasta: A }, old: {} })).toEqual({
      tipo: 'alta',
      conductorId: 'c1',
      hasta: A,
    })
    expect(interpretarEvento({ eventType: 'UPDATE', new: { conductor_id: 'c1', hasta: B }, old: {} })).toEqual({
      tipo: 'alta',
      conductorId: 'c1',
      hasta: B,
    })
  })

  it('un DELETE es una baja con el id de la fila vieja', () => {
    expect(interpretarEvento({ eventType: 'DELETE', new: {}, old: { conductor_id: 'c1' } })).toEqual({
      tipo: 'baja',
      conductorId: 'c1',
    })
  })

  it('ignora eventos incompletos o desconocidos', () => {
    expect(interpretarEvento({ eventType: 'DELETE', new: {}, old: {} })).toBeNull()
    expect(interpretarEvento({ eventType: 'INSERT', new: { conductor_id: 'c1', hasta: 'mañana' }, old: {} })).toBeNull()
    expect(interpretarEvento({ eventType: 'INSERT', new: { hasta: A }, old: {} })).toBeNull()
    expect(interpretarEvento({ eventType: 'TRUNCATE', new: {}, old: {} })).toBeNull()
  })
})

describe('aplicarCambio', () => {
  it('un alta agrega o reemplaza', () => {
    expect(aplicarCambio({ c1: A }, { tipo: 'alta', conductorId: 'c1', hasta: B })).toEqual({ c1: B })
    expect(aplicarCambio({ c1: A }, { tipo: 'alta', conductorId: 'c2', hasta: B })).toEqual({ c1: A, c2: B })
  })

  it('una baja saca al conductor', () => {
    expect(aplicarCambio({ c1: A, c2: B }, { tipo: 'baja', conductorId: 'c1' })).toEqual({ c2: B })
  })

  it('una baja de alguien que no está devuelve el mismo mapa', () => {
    const mapa = { c1: A }
    expect(aplicarCambio(mapa, { tipo: 'baja', conductorId: 'c9' })).toBe(mapa)
  })
})

describe('idsVigentes', () => {
  it('deja solo a quien sigue disponible en ese momento', () => {
    expect(idsVigentes({ c1: A, c2: B }, MEDIODIA)).toEqual(['c1', 'c2'])
    expect(idsVigentes({ c1: A, c2: B }, Date.parse(A))).toEqual(['c2'])
  })
})

describe('msHastaProximoVencimiento', () => {
  it('devuelve cuánto falta para el vencimiento más cercano', () => {
    expect(msHastaProximoVencimiento({ c1: A, c2: B }, MEDIODIA)).toBe(60 * 60 * 1000)
  })

  it('devuelve null si no queda ningún vencimiento futuro', () => {
    expect(msHastaProximoVencimiento({ c1: A }, Date.parse(B))).toBeNull()
    expect(msHastaProximoVencimiento({}, MEDIODIA)).toBeNull()
  })
})
