import { describe, expect, it } from 'vitest'
import {
  minutosDesdeHora,
  proximoCambioDeTurno,
  rangoTurno,
  siguienteTurno,
  turnoActual,
  type ConfigTurnos,
} from './turnos'

const TOTORAS: ConfigTurnos = {
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  inicioTurnoDia: '06:00',
  inicioTurnoNoche: '22:00',
}

describe('turnoActual', () => {
  it.each([
    ['2026-11-29T08:59:00Z', '05:59: noche del día anterior', { fecha: '2026-11-28', franja: 'noche' }],
    ['2026-11-29T09:00:00Z', '06:00: empieza el día', { fecha: '2026-11-29', franja: 'dia' }],
    ['2026-11-30T00:59:00Z', '21:59: sigue el día', { fecha: '2026-11-29', franja: 'dia' }],
    ['2026-11-30T01:00:00Z', '22:00: empieza la noche', { fecha: '2026-11-29', franja: 'noche' }],
    ['2026-11-30T02:59:00Z', '23:59: noche', { fecha: '2026-11-29', franja: 'noche' }],
    ['2026-11-30T03:00:00Z', '00:00: noche del día anterior', { fecha: '2026-11-29', franja: 'noche' }],
    ['2026-12-01T03:30:00Z', 'cambio de mes', { fecha: '2026-11-30', franja: 'noche' }],
    ['2027-01-01T05:00:00Z', 'cambio de año', { fecha: '2026-12-31', franja: 'noche' }],
  ] as const)('%s (%s)', (instante, _descripcion, esperado) => {
    expect(turnoActual(new Date(instante), TOTORAS)).toEqual(esperado)
  })

  it('acepta horas con segundos (formato de Postgres)', () => {
    const conSegundos = { ...TOTORAS, inicioTurnoDia: '06:00:00', inicioTurnoNoche: '22:00:00' }
    expect(turnoActual(new Date('2026-11-29T09:00:00Z'), conSegundos)).toEqual({ fecha: '2026-11-29', franja: 'dia' })
  })

  it('respeta franjas configuradas por localidad', () => {
    const otraLocalidad = { ...TOTORAS, inicioTurnoDia: '07:00', inicioTurnoNoche: '21:00' }
    expect(turnoActual(new Date('2026-11-29T09:30:00Z'), otraLocalidad)).toEqual({ fecha: '2026-11-28', franja: 'noche' })
    expect(turnoActual(new Date('2026-11-29T10:00:00Z'), otraLocalidad)).toEqual({ fecha: '2026-11-29', franja: 'dia' })
  })
})

describe('rangoTurno', () => {
  it('el turno día va de 06:00 a 22:00 de la misma fecha', () => {
    const rango = rangoTurno({ fecha: '2026-11-29', franja: 'dia' }, TOTORAS)
    expect(rango.inicio.toISOString()).toBe('2026-11-29T09:00:00.000Z')
    expect(rango.fin.toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('el turno noche va de 22:00 a las 06:00 del día siguiente', () => {
    const rango = rangoTurno({ fecha: '2026-11-29', franja: 'noche' }, TOTORAS)
    expect(rango.inicio.toISOString()).toBe('2026-11-30T01:00:00.000Z')
    expect(rango.fin.toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })
})

describe('siguienteTurno', () => {
  it('después del día viene la noche de la misma fecha', () => {
    expect(siguienteTurno({ fecha: '2026-11-29', franja: 'dia' })).toEqual({ fecha: '2026-11-29', franja: 'noche' })
  })

  it('después de la noche viene el día siguiente', () => {
    expect(siguienteTurno({ fecha: '2026-11-30', franja: 'noche' })).toEqual({ fecha: '2026-12-01', franja: 'dia' })
  })
})

describe('proximoCambioDeTurno', () => {
  it('al mediodía, el próximo cambio es a las 22:00', () => {
    expect(proximoCambioDeTurno(new Date('2026-11-29T15:00:00Z'), TOTORAS).toISOString()).toBe('2026-11-30T01:00:00.000Z')
  })

  it('a las 23:00, el próximo cambio es a las 06:00', () => {
    expect(proximoCambioDeTurno(new Date('2026-11-30T02:00:00Z'), TOTORAS).toISOString()).toBe('2026-11-30T09:00:00.000Z')
  })
})

describe('minutosDesdeHora', () => {
  it('convierte HH:MM a minutos', () => {
    expect(minutosDesdeHora('22:30')).toBe(22 * 60 + 30)
  })

  it.each(['24:00', '6:00', 'abc', '12:60'])('rechaza "%s"', (hora) => {
    expect(() => minutosDesdeHora(hora)).toThrow('Hora inválida')
  })
})
