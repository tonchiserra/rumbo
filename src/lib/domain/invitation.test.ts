import { describe, expect, it } from 'vitest'
import { claimUrl, invitationMessage, whatsAppShareLink } from './invitation'

const TOKEN = 'abcDEF123_-abcDEF123_-abcDEF123_-abcDEF123'

describe('claimUrl', () => {
  it('builds the claim link on the same origin', () => {
    expect(claimUrl('https://rumbo.vercel.app', TOKEN)).toBe(`https://rumbo.vercel.app/reclamar/${TOKEN}`)
  })

  it('does not duplicate the slash of the origin', () => {
    expect(claimUrl('http://localhost:3100/', TOKEN)).toBe(`http://localhost:3100/reclamar/${TOKEN}`)
  })
})

describe('invitationMessage', () => {
  it('greets by first name, includes the link and says when it expires', () => {
    expect(
      invitationMessage({
        driverName: 'Ana María Pérez',
        appName: 'Rumbo',
        townName: 'Totoras',
        url: `https://rumbo.vercel.app/reclamar/${TOKEN}`,
        expiresAt: new Date('2026-12-06T18:00:00Z'),
        timeZone: 'America/Argentina/Buenos_Aires',
      }),
    ).toBe(
      'Hola Ana, te sumamos a Rumbo, la app de remises de Totoras. ' +
        `Entrá a este enlace para tomar tu perfil y aceptar que se publiquen tus datos: https://rumbo.vercel.app/reclamar/${TOKEN}\n` +
        'El enlace vence el domingo 6 de diciembre y sirve una sola vez.',
    )
  })
})

describe('whatsAppShareLink', () => {
  it('opens the chat with the driver when there is a WhatsApp number', () => {
    expect(whatsAppShareLink('+5493476000177', 'Hola Ana')).toBe('https://wa.me/5493476000177?text=Hola%20Ana')
  })

  it('lets the admin pick the contact when there is none', () => {
    expect(whatsAppShareLink(null, 'Hola Ana')).toBe('https://wa.me/?text=Hola%20Ana')
  })
})
