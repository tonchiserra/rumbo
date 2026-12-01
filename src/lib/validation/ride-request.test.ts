import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { readRideRequestForm, readRideRequestIdForm } from './ride-request'

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.append(name, value)
  return data
}

const VALID = {
  origin: '  San Martín 450 ',
  destination: 'Hospital',
  passengers: '2',
  notes: '',
  contactName: 'Paula Gómez',
  contactPhone: '3476 15 123456',
  consent: 'on',
}

describe('readRideRequestForm', () => {
  it('trims the addresses, normalizes the WhatsApp and drops an empty note', () => {
    const parsed = readRideRequestForm(form(VALID))
    expect(parsed.success).toBe(true)
    expect(parsed.data).toEqual({
      origin: 'San Martín 450',
      destination: 'Hospital',
      passengers: 2,
      notes: null,
      contactName: 'Paula Gómez',
      contactPhone: '+5493476123456',
    })
  })

  it('asks for both addresses', () => {
    const parsed = readRideRequestForm(form({ ...VALID, origin: ' ', destination: 'ab' }))
    expect(parsed.success).toBe(false)
    expect(fieldErrors(parsed.error!)).toMatchObject({
      origin: 'Escribí la dirección donde te buscan.',
      destination: 'Escribí a dónde vas.',
    })
  })

  it('takes 1 to 6 passengers', () => {
    expect(readRideRequestForm(form({ ...VALID, passengers: '6' })).success).toBe(true)
    for (const passengers of ['0', '7', '', 'dos', '2.5']) {
      const parsed = readRideRequestForm(form({ ...VALID, passengers }))
      expect(parsed.success).toBe(false)
      expect(fieldErrors(parsed.error!).passengers).toBe('Pueden viajar de 1 a 6 personas.')
    }
  })

  it('needs a mobile for WhatsApp', () => {
    const parsed = readRideRequestForm(form({ ...VALID, contactPhone: '123' }))
    expect(parsed.success).toBe(false)
    expect(fieldErrors(parsed.error!).contactPhone).toMatch(/^Revisá el WhatsApp/)
  })

  it('needs consent to share the contact with the driver', () => {
    const parsed = readRideRequestForm(form({ ...VALID, consent: '' }))
    expect(parsed.success).toBe(false)
    expect(fieldErrors(parsed.error!).consent).toMatch(/^Para pedir el viaje/)
  })

  it('caps the note at 200 characters', () => {
    expect(readRideRequestForm(form({ ...VALID, notes: 'a'.repeat(200) })).success).toBe(true)
    expect(readRideRequestForm(form({ ...VALID, notes: 'a'.repeat(201) })).success).toBe(false)
  })
})

describe('readRideRequestIdForm', () => {
  it('accepts a uuid only', () => {
    expect(readRideRequestIdForm(form({ requestId: '60000000-0000-4000-8000-000000000001' })).success).toBe(true)
    expect(readRideRequestIdForm(form({ requestId: 'abc' })).success).toBe(false)
  })
})
