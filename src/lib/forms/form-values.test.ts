import { describe, expect, it } from 'vitest'
import { fieldError, firstValue, hasValue, isPristine, readFormValues } from './form-values'

describe('readFormValues', () => {
  it('keeps every text value, including repeated fields such as checkboxes', () => {
    const form = new FormData()
    form.append('name', 'Ana Pérez')
    form.append('services', 'aeropuerto')
    form.append('services', 'mascotas')
    form.append('photo', new Blob(['x']), 'photo.webp')
    expect(readFormValues(form)).toEqual({ name: ['Ana Pérez'], services: ['aeropuerto', 'mascotas'] })
  })
})

describe('value helpers', () => {
  const values = { name: ['Ana Pérez'], services: ['aeropuerto'] }

  it('reads the first value and checks checkbox values', () => {
    expect(firstValue(values, 'name')).toBe('Ana Pérez')
    expect(firstValue(values, 'phone')).toBeUndefined()
    expect(hasValue(values, 'services', 'aeropuerto')).toBe(true)
    expect(hasValue(values, 'services', 'mascotas')).toBe(false)
  })

  it('tells a form that was never submitted (or succeeded) from one that failed', () => {
    expect(isPristine({})).toBe(true)
    expect(isPristine(values)).toBe(false)
  })
})

describe('fieldError', () => {
  it('returns the message of a field when the action failed', () => {
    const failed = {
      ok: false as const,
      error: { code: 'invalid' as const, message: 'Revisá los datos.', fields: { phone: 'El teléfono no es válido.' } },
    }
    expect(fieldError(failed, 'phone')).toBe('El teléfono no es válido.')
    expect(fieldError(failed, 'name')).toBeUndefined()
    expect(fieldError({ ok: true, data: undefined }, 'phone')).toBeUndefined()
    expect(fieldError(null, 'phone')).toBeUndefined()
  })
})
