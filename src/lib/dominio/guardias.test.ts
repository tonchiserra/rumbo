import { describe, expect, it } from 'vitest'
import { buscarTurno, etiquetaFranja, proximasGuardias } from './guardias'

describe('etiquetaFranja', () => {
  it('nombra cada franja', () => {
    expect(etiquetaFranja('dia')).toBe('Día')
    expect(etiquetaFranja('noche')).toBe('Noche')
  })
})

describe('buscarTurno', () => {
  const turnos = [
    { fecha: '2026-12-01', franja: 'dia' as const, nombre: 'Ana' },
    { fecha: '2026-12-01', franja: 'noche' as const, nombre: 'Bruno' },
  ]

  it('encuentra el turno por fecha y franja', () => {
    expect(buscarTurno(turnos, { fecha: '2026-12-01', franja: 'noche' })?.nombre).toBe('Bruno')
  })

  it('devuelve null si el turno no está cargado', () => {
    expect(buscarTurno(turnos, { fecha: '2026-12-02', franja: 'dia' })).toBeNull()
  })
})

describe('proximasGuardias', () => {
  const CONFIG = { zonaHoraria: 'America/Argentina/Buenos_Aires', inicioTurnoDia: '06:00', inicioTurnoNoche: '22:00' }
  const TURNOS = [
    { fecha: '2026-12-02', franja: 'noche' as const, conductorId: 'a' },
    { fecha: '2026-11-30', franja: 'noche' as const, conductorId: 'a' }, // terminó el 1/12 a las 06:00
    { fecha: '2026-12-01', franja: 'dia' as const, conductorId: 'a' }, // en curso
    { fecha: '2026-12-01', franja: 'noche' as const, conductorId: 'b' },
  ]
  const MEDIODIA_DEL_1 = new Date('2026-12-01T15:00:00Z') // 12:00 en Argentina

  it('devuelve los turnos del conductor que todavía no terminaron, ordenados, con inicio y fin', () => {
    expect(proximasGuardias(TURNOS, 'a', MEDIODIA_DEL_1, CONFIG, 5)).toEqual([
      { fecha: '2026-12-01', franja: 'dia', inicio: '2026-12-01T09:00:00.000Z', fin: '2026-12-02T01:00:00.000Z' },
      { fecha: '2026-12-02', franja: 'noche', inicio: '2026-12-03T01:00:00.000Z', fin: '2026-12-03T09:00:00.000Z' },
    ])
  })

  it('respeta el límite', () => {
    expect(proximasGuardias(TURNOS, 'a', MEDIODIA_DEL_1, CONFIG, 1)).toHaveLength(1)
  })

  it('no devuelve nada para quien no tiene turnos', () => {
    expect(proximasGuardias(TURNOS, 'z', MEDIODIA_DEL_1, CONFIG, 5)).toEqual([])
  })
})
