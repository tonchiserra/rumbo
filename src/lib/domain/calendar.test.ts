import { describe, expect, it } from 'vitest'
import { diasDelMes, esMesValido, mesDeFecha, nombreDelMes, rangoDelMes, sumarMeses } from './calendario'

describe('esMesValido', () => {
  it.each(['2026-01', '2026-12'])('acepta %s', (mes) => {
    expect(esMesValido(mes)).toBe(true)
  })

  it('rechaza lo que no es un mes YYYY-MM', () => {
    // Un bucle y no it.each: it.each expande los arreglos como argumentos.
    for (const valor of [undefined, '', '2026-13', '2026-00', '2026-1', '26-01', ['2026-01']]) {
      expect(esMesValido(valor)).toBe(false)
    }
  })
})

describe('mesDeFecha y sumarMeses', () => {
  it('toma el mes de una fecha', () => {
    expect(mesDeFecha('2026-12-31')).toBe('2026-12')
  })

  it('suma y resta meses cruzando el año', () => {
    expect(sumarMeses('2026-12', 1)).toBe('2027-01')
    expect(sumarMeses('2026-01', -1)).toBe('2025-12')
    expect(sumarMeses('2026-05', 0)).toBe('2026-05')
  })
})

describe('rangoDelMes', () => {
  it('va del primero al último día', () => {
    expect(rangoDelMes('2026-11')).toEqual({ desde: '2026-11-01', hasta: '2026-11-30' })
    expect(rangoDelMes('2026-02')).toEqual({ desde: '2026-02-01', hasta: '2026-02-28' })
    expect(rangoDelMes('2028-02')).toEqual({ desde: '2028-02-01', hasta: '2028-02-29' })
  })
})

describe('nombreDelMes', () => {
  it('nombra el mes en español con el año', () => {
    expect(nombreDelMes('2026-12')).toMatch(/^diciembre.*2026$/)
  })
})

describe('diasDelMes', () => {
  it('arma un día por fecha y ubica cada turno en su franja', () => {
    const turnos = [
      { fecha: '2026-02-01', franja: 'noche' as const, nombre: 'Bruno' },
      { fecha: '2026-02-01', franja: 'dia' as const, nombre: 'Ana' },
      { fecha: '2026-02-28', franja: 'dia' as const, nombre: 'Carla' },
      { fecha: '2026-03-01', franja: 'dia' as const, nombre: 'Fuera del mes' },
    ]
    const dias = diasDelMes('2026-02', turnos)
    expect(dias).toHaveLength(28)
    expect(dias[0]).toEqual({
      fecha: '2026-02-01',
      dia: 1,
      turnos: { dia: turnos[1], noche: turnos[0] },
    })
    expect(dias[1]?.turnos).toEqual({ dia: null, noche: null })
    expect(dias[27]?.turnos.dia?.nombre).toBe('Carla')
  })
})
