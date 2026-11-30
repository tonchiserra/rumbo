import { describe, expect, it } from 'vitest'
import { callLink, carpoolJoinMessage, contactMessage, firstName, rideBookingMessage, whatsAppLink, whatsAppNumber } from './contact'

const AR = 'America/Argentina/Buenos_Aires'

describe('firstName', () => {
  it('takes the first word without extra spaces', () => {
    expect(firstName('  Ana   María Pérez ')).toBe('Ana')
  })
})

describe('links', () => {
  it('builds the call link', () => {
    expect(callLink('+5493476656875')).toBe('tel:+5493476656875')
  })

  it('builds the WhatsApp link with the encoded message', () => {
    expect(whatsAppLink('+5493476656875', 'Hola Ana, ¿todo bien?')).toBe(
      'https://wa.me/5493476656875?text=Hola%20Ana%2C%20%C2%BFtodo%20bien%3F',
    )
  })
})

describe('messages', () => {
  it('general contact message', () => {
    expect(contactMessage({ driverName: 'Diego Ruiz', appName: 'Rumbo' })).toBe(
      'Hola Diego, te escribo desde Rumbo. Necesito un remis.',
    )
  })

  it('booking one seat on a shared ride', () => {
    expect(
      rideBookingMessage({
        driverName: 'Bruno Gómez',
        destination: 'Rosario',
        departsAt: new Date('2026-11-12T10:00:00Z'),
        seats: 1,
        timeZone: AR,
      }),
    ).toBe('Hola Bruno, quiero reservar 1 lugar para el viaje a Rosario del jueves 12 de noviembre a las 07:00.')
  })

  it('booking several seats', () => {
    expect(
      rideBookingMessage({
        driverName: 'Bruno',
        destination: 'Rosario',
        departsAt: new Date('2026-11-12T10:00:00Z'),
        seats: 3,
        timeZone: AR,
      }),
    ).toContain('quiero reservar 3 lugares para el viaje a Rosario')
  })
})

describe('whatsAppNumber', () => {
  it('uses the WhatsApp number on file', () => {
    expect(whatsAppNumber({ phone: '+543476400000', whatsapp: '+5493476000001' })).toBe('+5493476000001')
  })

  it('without WhatsApp, uses the phone when it is a mobile', () => {
    expect(whatsAppNumber({ phone: '+5493476000001', whatsapp: null })).toBe('+5493476000001')
  })

  it('without WhatsApp and with a landline, there is no WhatsApp', () => {
    expect(whatsAppNumber({ phone: '+543476400000', whatsapp: null })).toBeNull()
  })
})

describe('carpoolJoinMessage', () => {
  it('asks to join the trip with its date, time and how many people', () => {
    expect(
      carpoolJoinMessage({
        contactName: 'Laura Méndez',
        destination: 'Rosario',
        departsAt: new Date('2026-12-01T11:30:00Z'),
        seats: 2,
        timeZone: 'America/Argentina/Buenos_Aires',
        appName: 'Rumbo',
      }),
    ).toBe('Hola Laura, vi en Rumbo tu viaje a Rosario del martes 1 de diciembre a las 08:30. ¿Me puedo sumar? Somos 2.')
  })
})
