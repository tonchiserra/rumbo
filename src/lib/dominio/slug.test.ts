import { describe, expect, it } from 'vitest'
import { esSlugValido, LARGO_MAXIMO_SLUG, slugify, slugUnico } from './slug'

describe('slugify', () => {
  it.each([
    ['Diego Scattolini', 'diego-scattolini'],
    ['Almirón Mónica', 'almiron-monica'],
    ['Peña & Hijos', 'pena-hijos'],
    ['Ñandú', 'nandu'],
    ['  --Hola--  ', 'hola'],
    ['', ''],
  ])('"%s" → "%s"', (texto, esperado) => {
    expect(slugify(texto)).toBe(esperado)
  })

  it('corta en el largo máximo sin dejar un guion al final', () => {
    const resultado = slugify('palabra '.repeat(10))
    expect(resultado.length).toBeLessThanOrEqual(LARGO_MAXIMO_SLUG)
    expect(resultado.endsWith('-')).toBe(false)
  })
})

describe('slugUnico', () => {
  it('devuelve la base si está libre', () => {
    expect(slugUnico('ana', new Set())).toBe('ana')
  })

  it('agrega el primer sufijo libre', () => {
    expect(slugUnico('diego', new Set(['diego', 'diego-2']))).toBe('diego-3')
  })

  it('respeta el largo máximo al agregar el sufijo', () => {
    const base = 'a'.repeat(LARGO_MAXIMO_SLUG)
    const resultado = slugUnico(base, new Set([base]))
    expect(resultado).toBe(`${'a'.repeat(LARGO_MAXIMO_SLUG - 2)}-2`)
  })
})

describe('esSlugValido', () => {
  it.each(['ana-perez', 'totoras', 'a1-b2'])('acepta %s', (slug) => {
    expect(esSlugValido(slug)).toBe(true)
  })

  it.each(['', 'Ana', '-ana', 'ana-', 'ana--perez', 'ana perez', '_', 'a'.repeat(LARGO_MAXIMO_SLUG + 1)])(
    'rechaza "%s"',
    (slug) => {
      expect(esSlugValido(slug)).toBe(false)
    },
  )
})
