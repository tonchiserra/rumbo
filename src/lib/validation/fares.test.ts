import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { diffFares, readFaresForm } from './fares'

const IDS = ['dest-1', 'dest-2', 'dest-3']

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.append(name, value)
  return data
}

describe('readFaresForm', () => {
  it('reads one price and note per destination; empty means no own fare', () => {
    const result = readFaresForm(
      form({ 'price:dest-1': '48.000', 'note:dest-1': ' Ida y vuelta ', 'price:dest-2': '', 'note:dest-2': '' }),
      IDS,
    )
    expect(result.data).toEqual([
      { destinationId: 'dest-1', price: 48000, note: 'Ida y vuelta' },
      { destinationId: 'dest-2', price: null, note: null },
    ])
  })

  it('leaves out a destination the form did not send, so its own fare is not deleted', () => {
    const submitted = readFaresForm(form({ 'price:dest-1': '', 'note:dest-1': '' }), IDS).data ?? []
    expect(submitted).toEqual([{ destinationId: 'dest-1', price: null, note: null }])
    const current = [{ destinationId: 'dest-3', price: 20000, note: null }]
    expect(diffFares(current, submitted)).toEqual({ upserts: [], deletes: [] })
  })

  it('keys the errors by field name', () => {
    const result = readFaresForm(form({ 'price:dest-1': 'caro', 'note:dest-2': 'sin precio' }), IDS)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({
      'price:dest-1': 'Escribí el precio en pesos, sin centavos (por ejemplo 45.000).',
    })
  })

  it('a note without a price is an error', () => {
    const result = readFaresForm(form({ 'note:dest-2': 'sin precio' }), IDS)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({ 'price:dest-2': 'Escribí el precio o borrá la nota.' })
  })

  it('rejects a note over 140 characters', () => {
    const result = readFaresForm(form({ 'price:dest-1': '3.000', 'note:dest-1': 'x'.repeat(141) }), IDS)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({ 'note:dest-1': 'La nota puede tener hasta 140 caracteres.' })
  })

  it('ignores fields of destinations that are not in the town', () => {
    const result = readFaresForm(form({ 'price:other': '1.000', 'price:dest-3': '$ 5.000' }), IDS)
    expect(result.data).toEqual([{ destinationId: 'dest-3', price: 5000, note: null }])
  })
})

describe('diffFares', () => {
  const current = [
    { destinationId: 'dest-1', price: 48000, note: null },
    { destinationId: 'dest-2', price: 20000, note: 'Ida' },
  ]

  it('writes only what changed and deletes what was emptied', () => {
    expect(
      diffFares(current, [
        { destinationId: 'dest-1', price: 48000, note: null },
        { destinationId: 'dest-2', price: null, note: null },
        { destinationId: 'dest-3', price: 55000, note: null },
      ]),
    ).toEqual({ upserts: [{ destinationId: 'dest-3', price: 55000, note: null }], deletes: ['dest-2'] })
  })

  it('a new note is a change', () => {
    expect(diffFares(current, [{ destinationId: 'dest-1', price: 48000, note: 'Con equipaje' }]).upserts).toHaveLength(1)
  })

  it('emptying a destination without an own fare does nothing', () => {
    expect(diffFares([], [{ destinationId: 'dest-1', price: null, note: null }])).toEqual({ upserts: [], deletes: [] })
  })
})
