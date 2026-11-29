import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { DRIVER_FORM_FIELDS, readDriverForm } from './driver'

function form(values: Record<string, string | string[]>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(name, item)
  }
  return data
}

const VALID = {
  name: '  Nora Núñez ',
  phone: '3476 15 656875',
  phoneIsMobile: 'on',
  whatsapp: '',
  bio: '',
  vehicleMake: 'Fiat',
  vehicleModel: 'Cronos',
  vehicleColor: '',
  vehicleSeats: '4',
  services: ['dentro-del-pueblo', 'mascotas', 'mascotas'],
}

describe('readDriverForm', () => {
  it('normalizes the phone and turns empty fields into null', () => {
    const result = readDriverForm(form(VALID))
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      name: 'Nora Núñez',
      phone: '+5493476656875',
      whatsapp: null,
      bio: null,
      vehicleMake: 'Fiat',
      vehicleModel: 'Cronos',
      vehicleColor: null,
      vehicleSeats: 4,
      services: ['dentro-del-pueblo', 'mascotas'],
    })
  })

  it('a landline without "¿Es celular?" stays a landline', () => {
    const result = readDriverForm(form({ ...VALID, phone: '3476 421234', phoneIsMobile: [] }))
    expect(result.data?.phone).toBe('+543476421234')
  })

  it('a WhatsApp different from the phone is stored as a mobile', () => {
    const result = readDriverForm(form({ ...VALID, phone: '3476 421234', phoneIsMobile: [], whatsapp: '3476 656875' }))
    expect(result.data).toMatchObject({ phone: '+543476421234', whatsapp: '+5493476656875' })
  })

  it('a WhatsApp equal to the phone is stored as null', () => {
    const result = readDriverForm(form({ ...VALID, whatsapp: '+54 9 3476 65-6875' }))
    expect(result.data?.whatsapp).toBeNull()
  })

  it('reports every invalid field at once, in Spanish', () => {
    const result = readDriverForm(
      form({ ...VALID, name: 'A', phone: '123', whatsapp: 'abc', vehicleSeats: '40', services: ['Mascotas!'] }),
    )
    expect(result.success).toBe(false)
    if (result.success) return
    expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(['name', 'phone', 'services', 'vehicleSeats', 'whatsapp'])
    expect(fieldErrors(result.error).vehicleSeats).toBe('Los lugares van de 1 a 20.')
  })

  it('a name without letters is not valid (the slug would be empty)', () => {
    const result = readDriverForm(form({ ...VALID, name: '!!!' }))
    expect(result.success).toBe(false)
  })

  it('DRIVER_FORM_FIELDS names every field it reads (plan 4 builds its form with them)', () => {
    const data = new FormData()
    data.set(DRIVER_FORM_FIELDS.name, 'Nora Núñez')
    data.set(DRIVER_FORM_FIELDS.phone, '3476 421234')
    data.set(DRIVER_FORM_FIELDS.whatsapp, '3476 656875')
    data.set(DRIVER_FORM_FIELDS.bio, 'Hola')
    data.set(DRIVER_FORM_FIELDS.vehicleMake, 'Fiat')
    data.set(DRIVER_FORM_FIELDS.vehicleModel, 'Cronos')
    data.set(DRIVER_FORM_FIELDS.vehicleColor, 'Rojo')
    data.set(DRIVER_FORM_FIELDS.vehicleSeats, '4')
    data.append(DRIVER_FORM_FIELDS.services, 'mascotas')
    expect(readDriverForm(data).data).toEqual({
      name: 'Nora Núñez',
      phone: '+543476421234',
      whatsapp: '+5493476656875',
      bio: 'Hola',
      vehicleMake: 'Fiat',
      vehicleModel: 'Cronos',
      vehicleColor: 'Rojo',
      vehicleSeats: 4,
      services: ['mascotas'],
    })
  })

  it('missing fields count as empty', () => {
    const result = readDriverForm(form({}))
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toMatchObject({ name: 'Escribí tu nombre y apellido.', phone: 'Escribí tu teléfono.' })
  })
})
