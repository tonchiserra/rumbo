import { firstName, whatsAppLink } from './contact'
import { longDate } from './format'

/** User-visible route of the claim page (plan 3). */
export const INVITATION_PATH = '/reclamar'

export function claimUrl(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, '')}${INVITATION_PATH}/${encodeURIComponent(token)}`
}

/** WhatsApp message the admin sends with the invitation (spec 9.4 A). */
export function invitationMessage({
  driverName,
  appName,
  townName,
  url,
  expiresAt,
  timeZone,
}: {
  driverName: string
  appName: string
  townName: string
  url: string
  expiresAt: Date
  timeZone: string
}): string {
  return (
    `Hola ${firstName(driverName)}, te sumamos a ${appName}, la app de remises de ${townName}. ` +
    `Entrá a este enlace para tomar tu perfil y aceptar que se publiquen tus datos: ${url}\n` +
    `El enlace vence el ${longDate(expiresAt, timeZone)} y sirve una sola vez.`
  )
}

/** With a number it opens that chat; without one (a landline), WhatsApp lets the admin pick the contact. */
export function whatsAppShareLink(number: string | null, message: string): string {
  return number ? whatsAppLink(number, message) : `https://wa.me/?text=${encodeURIComponent(message)}`
}
