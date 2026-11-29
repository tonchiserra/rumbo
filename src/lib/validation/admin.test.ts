import { describe, expect, it } from 'vitest'
import { dutyAssignmentSchema, monthSchema, readBaseFareForm, readDestinationForm } from './admin'
import { priceField } from './price'

function form(entries: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(entries)) data.set(name, value)
  return data
}

const PRICE_MESSAGE = 'Escribí el precio en pesos, sin centavos (por ejemplo 45.000).'

describe('readBaseFareForm', () => {
  it('accepts whole pesos the way people write them', () => {
    for (const [input, price] of [
      ['45000', 45000],
      [' 45.000 ', 45000],
      ['$ 3.000', 3000],
      ['100000000', 100000000],
    ] as const) {
      expect(readBaseFareForm(form({ price: input })).data).toEqual({ price })
    }
  })

  it('rejects what is not a whole positive amount with the message of the driver fares', () => {
    for (const input of ['', 'abc', '12,50', '0', '100000001']) {
      const message = readBaseFareForm(form({ price: input })).error?.issues[0]?.message
      expect(message).toBe(PRICE_MESSAGE)
      expect(message).toBe(priceField.safeParse(input).error?.issues[0]?.message)
    }
    expect(readBaseFareForm(new FormData()).error?.issues[0]).toMatchObject({ path: ['price'], message: PRICE_MESSAGE })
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
})
