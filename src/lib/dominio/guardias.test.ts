import { describe, expect, it } from 'vitest'
import { buscarTurno, etiquetaFranja } from './guardias'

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
