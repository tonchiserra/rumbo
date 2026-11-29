import { describe, expect, it } from 'vitest'
import { isValidSlug, MAX_SLUG_LENGTH, slugify, uniqueSlug } from './slug'

describe('slugify', () => {
  it.each([
    ['Diego Scattolini', 'diego-scattolini'],
    ['Almirón Mónica', 'almiron-monica'],
    ['Peña & Hijos', 'pena-hijos'],
    ['Ñandú', 'nandu'],
    ['  --Hola--  ', 'hola'],
    ['', ''],
  ])('"%s" → "%s"', (text, expected) => {
    expect(slugify(text)).toBe(expected)
  })

  it('cuts at the maximum length without leaving a trailing hyphen', () => {
    const result = slugify('palabra '.repeat(10))
    expect(result.length).toBeLessThanOrEqual(MAX_SLUG_LENGTH)
    expect(result.endsWith('-')).toBe(false)
  })
})

describe('uniqueSlug', () => {
  it('returns the base if it is free', () => {
    expect(uniqueSlug('ana', new Set())).toBe('ana')
  })

  it('adds the first free suffix', () => {
    expect(uniqueSlug('diego', new Set(['diego', 'diego-2']))).toBe('diego-3')
  })

  it('respects the maximum length when adding the suffix', () => {
    const base = 'a'.repeat(MAX_SLUG_LENGTH)
    const result = uniqueSlug(base, new Set([base]))
    expect(result).toBe(`${'a'.repeat(MAX_SLUG_LENGTH - 2)}-2`)
  })
})

describe('isValidSlug', () => {
  it.each(['ana-perez', 'totoras', 'a1-b2'])('accepts %s', (slug) => {
    expect(isValidSlug(slug)).toBe(true)
  })

  it.each(['', 'Ana', '-ana', 'ana-', 'ana--perez', 'ana perez', '_', 'a'.repeat(MAX_SLUG_LENGTH + 1)])(
    'rejects "%s"',
    (slug) => {
      expect(isValidSlug(slug)).toBe(false)
    },
  )
})
