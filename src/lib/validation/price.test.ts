import { describe, expect, it } from 'vitest'
import { priceInputText } from '@/lib/domain/format'
import { optionalPriceField, optionalText, parsePrice, priceField } from './price'

describe('parsePrice', () => {
  it.each([
    ['45000', 45000],
    ['45.000', 45000],
    ['$ 45.000', 45000],
    ['$45.000', 45000],
    ['1.234.567', 1234567],
    [' 3000 ', 3000],
  ])('"%s" → %d', (text, expected) => {
    expect(parsePrice(text)).toBe(expected)
  })

  it.each(['', 'abc', '45,50', '45.00', '4.5000', '-100', '1e5'])('"%s" is not a price', (text) => {
    expect(parsePrice(text)).toBeNull()
  })
})

describe('price fields', () => {
  it('a required price rejects empty, zero and the database limit', () => {
    expect(priceField.safeParse('12.000')).toMatchObject({ success: true, data: 12000 })
    expect(priceField.safeParse('').success).toBe(false)
    expect(priceField.safeParse('0').success).toBe(false)
    expect(priceField.safeParse('100.000.001').success).toBe(false)
  })

  it('an optional price turns empty into null', () => {
    expect(optionalPriceField.safeParse('  ')).toMatchObject({ success: true, data: null })
    expect(optionalPriceField.safeParse('3.000')).toMatchObject({ success: true, data: 3000 })
    expect(optionalPriceField.safeParse('tres mil').success).toBe(false)
  })

  it('optional text trims and turns empty into null', () => {
    const field = optionalText(5, 'Muy largo')
    expect(field.safeParse('  hola ')).toMatchObject({ success: true, data: 'hola' })
    expect(field.safeParse('   ')).toMatchObject({ success: true, data: null })
    expect(field.safeParse('larguísimo').success).toBe(false)
  })
})

describe('priceInputText', () => {
  it('formats with dots and parsePrice reads it back', () => {
    expect(priceInputText(48000)).toBe('48.000')
    expect(priceInputText(500)).toBe('500')
    expect(parsePrice(priceInputText(1234567))).toBe(1234567)
  })
})
