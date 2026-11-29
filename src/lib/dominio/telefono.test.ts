import { describe, expect, it } from 'vitest'
import { esCelularAR, formatearTelefono, normalizarTelefonoAR } from './telefono'

describe('normalizarTelefonoAR', () => {
  it.each([
    ['3476 656875', true, '+5493476656875'],
    ['3476 656875', false, '+543476656875'],
    ['03476 15656875', false, '+5493476656875'], // el "15" delata que es celular
    ['+54 9 3476 656875', true, '+5493476656875'],
    ['0341 156677071', true, '+5493416677071'],
    ['341 6677071', false, '+543416677071'],
    ['11 2345 6789', true, '+5491123456789'],
    ['+54 3476 656875', true, '+5493476656875'],
  ] as const)('"%s" (celular: %s) → %s', (entrada, celular, esperado) => {
    expect(normalizarTelefonoAR(entrada, { celular })).toBe(esperado)
  })

  it.each(['15 2345 6789', '123', '+1 202 555 0123', '', 'abc'])('rechaza "%s"', (entrada) => {
    expect(normalizarTelefonoAR(entrada, { celular: true })).toBeNull()
  })
})

describe('formatearTelefono', () => {
  it('muestra el formato internacional legible', () => {
    expect(formatearTelefono('+5493476656875')).toBe('+54 9 3476 65 6875')
  })

  it('si no puede parsear, devuelve el texto tal cual', () => {
    expect(formatearTelefono('no-es-un-telefono')).toBe('no-es-un-telefono')
  })
})

describe('esCelularAR', () => {
  it('los celulares argentinos empiezan con +549', () => {
    expect(esCelularAR('+5493476656875')).toBe(true)
    expect(esCelularAR('+543476656875')).toBe(false)
  })
})
