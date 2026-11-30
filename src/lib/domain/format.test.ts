import { describe, expect, it } from 'vitest'
import { ageText, capitalize, formatPrice, initials, longDate, relativeDayLabel, shortTime, vehicleText } from './format'

const AR = 'America/Argentina/Buenos_Aires'

describe('formatPrice', () => {
  // es-AR separates "$" from the number with a non-breaking space (U+00A0).
  it.each([
    [15000, '$ 15.000'],
    [1234567, '$ 1.234.567'],
    [0, '$ 0'],
  ])('%i → %s', (pesos, expected) => {
    expect(formatPrice(pesos)).toBe(expected)
  })
})

describe('longDate', () => {
  it('formats weekday, day number and month in Argentina', () => {
    expect(longDate(new Date('2026-11-12T10:00:00Z'), AR)).toBe('jueves 12 de noviembre')
  })
})

describe('shortTime', () => {
  it('formats in 24 h with Argentina time', () => {
    expect(shortTime(new Date('2026-11-12T10:00:00Z'), AR)).toBe('07:00')
  })

  it('midnight is 00:00', () => {
    expect(shortTime(new Date('2026-11-12T03:00:00Z'), AR)).toBe('00:00')
  })
})

describe('ageText', () => {
  it.each([
    [0, 'Actualizado hoy'],
    [1, 'Actualizado ayer'],
    [12, 'Actualizado hace 12 días'],
  ])('%i days → %s', (days, expected) => {
    expect(ageText(days)).toBe(expected)
  })
})

describe('vehicleText', () => {
  it('joins make and model, color and seats', () => {
    expect(vehicleText({ make: 'Toyota', model: 'Etios', color: 'Gris', seats: 4 })).toBe('Toyota Etios · Gris · 4 lugares')
  })

  it('omits what is missing and uses the singular for one seat', () => {
    expect(vehicleText({ make: null, model: 'Spin', color: null, seats: 1 })).toBe('Spin · 1 lugar')
  })

  it('returns null if there is no data', () => {
    expect(vehicleText({ make: null, model: null, color: null, seats: null })).toBeNull()
  })
})

describe('initials', () => {
  it.each([
    ['Ana Pérez', 'AP'],
    ['  ana   maría pérez ', 'AP'],
    ['Bruno', 'B'],
    ['', ''],
  ])('%s → %s', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })
})

describe('capitalize', () => {
  it('uppercases only the first letter', () => {
    expect(capitalize('jueves 12 de noviembre')).toBe('Jueves 12 de noviembre')
    expect(capitalize('')).toBe('')
  })
})

describe('relativeDayLabel', () => {
  it('names today and tomorrow, across a month change', () => {
    expect(relativeDayLabel('2026-11-30', '2026-11-30')).toBe('Hoy')
    expect(relativeDayLabel('2026-12-01', '2026-11-30')).toBe('Mañana')
  })

  it('returns null for any other day', () => {
    expect(relativeDayLabel('2026-12-02', '2026-11-30')).toBeNull()
    expect(relativeDayLabel('2026-11-29', '2026-11-30')).toBeNull()
  })
})
