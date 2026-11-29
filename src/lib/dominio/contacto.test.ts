import { describe, expect, it } from 'vitest'
import { linkLlamada, linkWhatsApp, mensajeContacto, mensajeReservaViaje, numeroWhatsApp, primerNombre } from './contacto'

const AR = 'America/Argentina/Buenos_Aires'

describe('primerNombre', () => {
  it('toma la primera palabra sin espacios extra', () => {
    expect(primerNombre('  Ana   María Pérez ')).toBe('Ana')
  })
})

describe('links', () => {
  it('arma el link de llamada', () => {
    expect(linkLlamada('+5493476656875')).toBe('tel:+5493476656875')
  })

  it('arma el link de WhatsApp con el mensaje codificado', () => {
    expect(linkWhatsApp('+5493476656875', 'Hola Ana, ¿todo bien?')).toBe(
      'https://wa.me/5493476656875?text=Hola%20Ana%2C%20%C2%BFtodo%20bien%3F',
    )
  })
})

describe('mensajes', () => {
  it('mensaje de contacto general', () => {
    expect(mensajeContacto({ nombreConductor: 'Diego Ruiz', nombreApp: 'transporte' })).toBe(
      'Hola Diego, te escribo desde transporte. Necesito un remis.',
    )
  })

  it('reserva de un lugar en un viaje compartido', () => {
    expect(
      mensajeReservaViaje({
        nombreConductor: 'Bruno Gómez',
        destino: 'Rosario',
        saleAt: new Date('2026-11-12T10:00:00Z'),
        lugares: 1,
        zonaHoraria: AR,
      }),
    ).toBe('Hola Bruno, quiero reservar 1 lugar para el viaje a Rosario del jueves 12 de noviembre a las 07:00.')
  })

  it('reserva de varios lugares', () => {
    expect(
      mensajeReservaViaje({
        nombreConductor: 'Bruno',
        destino: 'Rosario',
        saleAt: new Date('2026-11-12T10:00:00Z'),
        lugares: 3,
        zonaHoraria: AR,
      }),
    ).toContain('quiero reservar 3 lugares para el viaje a Rosario')
  })
})

describe('numeroWhatsApp', () => {
  it('usa el WhatsApp cargado', () => {
    expect(numeroWhatsApp({ telefono: '+543476400000', whatsapp: '+5493476000001' })).toBe('+5493476000001')
  })

  it('si no hay WhatsApp, usa el teléfono cuando es celular', () => {
    expect(numeroWhatsApp({ telefono: '+5493476000001', whatsapp: null })).toBe('+5493476000001')
  })

  it('si no hay WhatsApp y el teléfono es fijo, no hay WhatsApp', () => {
    expect(numeroWhatsApp({ telefono: '+543476400000', whatsapp: null })).toBeNull()
  })
})
