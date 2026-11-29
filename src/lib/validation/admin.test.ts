import { describe, expect, it } from 'vitest'
import { dutyAssignmentSchema, monthSchema, priceSchema, readBaseFareForm, readDestinationForm } from './admin'

function form(entries: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(entries)) data.set(name, value)
  return data
}

describe('priceSchema', () => {
  it('accepts whole pesos the way people write them', () => {
    for (const [input, price] of [
      ['45000', 45000],
      [' 45.000 ', 45000],
      ['$ 3.000', 3000],
      ['100000000', 100000000],
    ] as const) {
      expect(priceSchema.parse(input)).toBe(price)
    }
  })

  it('rejects what is not a whole positive amount, with the first message in Spanish', () => {
    for (const [input, message] of [
      ['', 'Escribí el precio.'],
      ['abc', 'Escribí el precio en pesos, solo números.'],
      ['12,50', 'Escribí el precio en pesos, solo números.'],
      ['0', 'El precio tiene que ser mayor a cero.'],
      ['100000001', 'El precio es demasiado alto.'],
    ] as const) {
      expect(priceSchema.safeParse(input).error?.issues[0]?.message).toBe(message)
    }
  })
})

describe('dutyAssignmentSchema', () => {
  it('accepts a driver or null (clearing the slot)', () => {
    const driverId = '00000000-0000-4000-8000-000000000101'
    expect(dutyAssignmentSchema.parse({ date: '2026-12-01', period: 'night', driverId })).toEqual({
      date: '2026-12-01',
      period: 'night',
      driverId,
    })
    expect(dutyAssignmentSchema.parse({ date: '2028-02-29', period: 'day', driverId: null }).driverId).toBeNull()
  })

  it('rejects impossible dates, unknown periods and ids that are not uuids', () => {
    const result = dutyAssignmentSchema.safeParse({ date: '2026-02-30', period: 'evening', driverId: 'abc' })
    expect(result.error?.issues.map((issue) => [issue.path.join('.'), issue.message])).toEqual([
      ['date', 'Fecha inválida.'],
      ['period', 'Turno inválido.'],
      ['driverId', 'Conductor inválido.'],
    ])
  })
})

describe('monthSchema', () => {
  it('accepts a YYYY-MM month', () => {
    expect(monthSchema.safeParse('2026-12').success).toBe(true)
    expect(monthSchema.safeParse('2026-13').success).toBe(false)
  })
})

describe('admin forms', () => {
  it('reads the name of a destination', () => {
    expect(readDestinationForm(form({ name: '  Rosario ' })).data).toEqual({ name: 'Rosario' })
    expect(readDestinationForm(form({ name: 'R' })).error?.issues[0]?.message).toBe('Escribí al menos 2 letras.')
    expect(readDestinationForm(new FormData()).error?.issues[0]?.message).toBe('Escribí el nombre del destino.')
  })

  it('reads the base fare', () => {
    expect(readBaseFareForm(form({ price: '45.000' })).data).toEqual({ price: 45000 })
    expect(readBaseFareForm(new FormData()).error?.issues[0]?.message).toBe('Escribí el precio.')
  })
})
