import { describe, expect, it } from 'vitest'
import { calcularDisponibleHasta, estaDisponible } from './disponibilidad'
import type { ConfigTurnos } from './turnos'

const TOTORAS: ConfigTurnos = {
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  inicioTurnoDia: '06:00',
  inicioTurnoNoche: '22:00',
}

describe('calcularDisponibleHasta', () => {
  const mediodia = new Date('2026-11-29T15:00:00Z') // 12:00 en Argentina

  it.each([
    ['1h', '2026-11-29T16:00:00.000Z'],
    ['2h', '2026-11-29T17:00:00.000Z'],
    ['4h', '2026-11-29T19:00:00.000Z'],
    ['hasta-cambio', '2026-11-30T01:00:00.000Z'],
  ] as const)('%s desde el mediodía', (opcion, esperado) => {
    expect(calcularDisponibleHasta(opcion, mediodia, TOTORAS).toISOString()).toBe(esperado)
  })

  it('de noche, "hasta el cambio" termina a las 06:00', () => {
    const lasOnce = new Date('2026-11-30T02:00:00Z') // 23:00 en Argentina
    expect(calcularDisponibleHasta('hasta-cambio', lasOnce, TOTORAS).toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })

  it('nunca supera las 12 horas', () => {
    const franjaLarga = { ...TOTORAS, inicioTurnoNoche: '23:30' }
    const lasSeis = new Date('2026-11-29T09:00:00Z') // 06:00; el cambio sería en 17,5 h
    expect(calcularDisponibleHasta('hasta-cambio', lasSeis, franjaLarga).toISOString()).toBe('2026-11-29T21:00:00.000Z')
  })
})

describe('estaDisponible', () => {
  const ahora = new Date('2026-11-29T15:00:00Z')

  it('sin fecha no está disponible', () => {
    expect(estaDisponible(null, ahora)).toBe(false)
  })

  it('con fecha futura está disponible', () => {
    expect(estaDisponible(new Date('2026-11-29T15:00:01Z'), ahora)).toBe(true)
  })

  it('si vence justo ahora ya no está disponible', () => {
    expect(estaDisponible(new Date('2026-11-29T15:00:00Z'), ahora)).toBe(false)
  })

  it('acepta los strings ISO que devuelve Postgres', () => {
    expect(estaDisponible('2026-11-29T18:00:00+00:00', ahora)).toBe(true)
  })

  it('un string inválido no está disponible', () => {
    expect(estaDisponible('no-es-una-fecha', ahora)).toBe(false)
  })
})
