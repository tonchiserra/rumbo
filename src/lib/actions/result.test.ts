import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { ERROR_MESSAGES, failure, failureFromPostgres, failureFromZod, fieldErrors, isFailure, success } from './result'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('success and failure', () => {
  it('wraps the data', () => {
    expect(success({ id: 'x' })).toEqual({ ok: true, data: { id: 'x' } })
  })

  it('only adds fields when there are any', () => {
    expect(failure('invalid', 'Revisá')).toEqual({ ok: false, error: { code: 'invalid', message: 'Revisá' } })
    expect(failure('invalid', 'Revisá', { name: 'Falta' })).toEqual({
      ok: false,
      error: { code: 'invalid', message: 'Revisá', fields: { name: 'Falta' } },
    })
  })
})

describe('failureFromPostgres', () => {
  it.each([
    ['42501', 'forbidden'],
    ['23505', 'conflict'],
    ['23514', 'invalid'],
    ['22023', 'invalid'],
    ['54000', 'rate-limited'],
  ] as const)('maps %s to %s with the Spanish message', (code, expected) => {
    expect(failureFromPostgres({ code, message: 'raw detail' })).toEqual({
      ok: false,
      error: { code: expected, message: ERROR_MESSAGES[expected] },
    })
  })

  it('anything else is internal, logged and never shown', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const result = failureFromPostgres({ code: 'PGRST301', message: 'JWT expired at 12:00' })
    expect(result).toEqual({ ok: false, error: { code: 'internal', message: ERROR_MESSAGES.internal } })
    expect(JSON.stringify(result)).not.toContain('JWT')
    expect(log).toHaveBeenCalledOnce()
  })

  it('an error without a code is internal', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(failureFromPostgres({ message: 'fetch failed' })).toMatchObject({ ok: false, error: { code: 'internal' } })
  })
})

describe('failureFromZod', () => {
  const schema = z.object({
    name: z.string().min(2, 'Muy corto').max(3, 'Muy largo'),
    seats: z.number({ error: 'Tiene que ser un número' }),
  })

  it('keeps the first message of each field', () => {
    const result = schema.safeParse({ name: '', seats: 'x' })
    if (result.success) throw new Error('expected a failure')
    expect(fieldErrors(result.error)).toEqual({ name: 'Muy corto', seats: 'Tiene que ser un número' })
    expect(failureFromZod(result.error)).toEqual({
      ok: false,
      error: { code: 'invalid', message: ERROR_MESSAGES.invalid, fields: { name: 'Muy corto', seats: 'Tiene que ser un número' } },
    })
  })

  it('ignores issues without a field', () => {
    const result = z.string({ error: 'Texto' }).safeParse(1)
    if (result.success) throw new Error('expected a failure')
    expect(fieldErrors(result.error)).toEqual({})
  })
})

describe('isFailure', () => {
  it('tells an action context from a failure', () => {
    expect(isFailure({ driverId: 'x' })).toBe(false)
    expect(isFailure(failure('forbidden', 'No'))).toBe(true)
  })
})
