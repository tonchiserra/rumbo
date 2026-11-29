import { describe, expect, it } from 'vitest'
import { formatPhone, isArMobile, normalizeArPhone } from './phone'

describe('normalizeArPhone', () => {
  it.each([
    ['3476 656875', true, '+5493476656875'],
    ['3476 656875', false, '+543476656875'],
    ['03476 15656875', false, '+5493476656875'], // the "15" gives away that it is a mobile
    ['+54 9 3476 656875', true, '+5493476656875'],
    ['0341 156677071', true, '+5493416677071'],
    ['341 6677071', false, '+543416677071'],
    ['11 2345 6789', true, '+5491123456789'],
    ['+54 3476 656875', true, '+5493476656875'],
  ] as const)('"%s" (mobile: %s) → %s', (input, mobile, expected) => {
    expect(normalizeArPhone(input, { mobile })).toBe(expected)
  })

  it.each(['15 2345 6789', '123', '+1 202 555 0123', '', 'abc'])('rejects "%s"', (input) => {
    expect(normalizeArPhone(input, { mobile: true })).toBeNull()
  })
})

describe('formatPhone', () => {
  it('shows the readable international format', () => {
    expect(formatPhone('+5493476656875')).toBe('+54 9 3476 65 6875')
  })

  it('if it cannot parse, returns the text as is', () => {
    expect(formatPhone('not-a-phone')).toBe('not-a-phone')
  })
})

describe('isArMobile', () => {
  it('Argentine mobiles start with +549', () => {
    expect(isArMobile('+5493476656875')).toBe(true)
    expect(isArMobile('+543476656875')).toBe(false)
  })
})
