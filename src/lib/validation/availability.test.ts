import { describe, expect, it } from 'vitest'
import { readAvailabilityForm } from './availability'

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.append(name, value)
  return data
}

describe('readAvailabilityForm', () => {
  it.each(['1h', '2h', '4h', 'until-shift-change', 'off'])('accepts %s', (option) => {
    expect(readAvailabilityForm(form({ option })).data).toBe(option)
  })

  it('rejects anything else', () => {
    expect(readAvailabilityForm(form({ option: '24h' })).success).toBe(false)
    expect(readAvailabilityForm(form({})).success).toBe(false)
  })
})
