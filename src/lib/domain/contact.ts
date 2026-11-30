import { longDate, shortTime } from './format'
import { isArMobile } from './phone'

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? ''
}

export function callLink(e164: string): string {
  return `tel:${e164}`
}

export function whatsAppLink(e164: string, message: string): string {
  return `https://wa.me/${e164.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`
}

export function contactMessage({ driverName, appName }: { driverName: string; appName: string }): string {
  return `Hola ${firstName(driverName)}, te escribo desde ${appName}. Necesito un remis.`
}

export function rideBookingMessage({
  driverName,
  destination,
  departsAt,
  seats,
  timeZone,
}: {
  driverName: string
  destination: string
  departsAt: Date
  seats: number
  timeZone: string
}): string {
  const seatsText = seats === 1 ? '1 lugar' : `${seats} lugares`
  return (
    `Hola ${firstName(driverName)}, quiero reservar ${seatsText} para el viaje a ${destination} ` +
    `del ${longDate(departsAt, timeZone)} a las ${shortTime(departsAt, timeZone)}.`
  )
}

/** WhatsApp number: the one on file or, if there is none, the phone when it is a mobile. A landline has no WhatsApp. */
export function whatsAppNumber({ phone, whatsapp }: { phone: string; whatsapp: string | null }): string | null {
  if (whatsapp) return whatsapp
  return isArMobile(phone) ? phone : null
}

/** "Hola Laura, vi en Rumbo tu viaje a Rosario del martes 1 de diciembre a las 08:30. ¿Me puedo sumar? Somos 2." */
export function carpoolJoinMessage({
  contactName,
  destination,
  departsAt,
  seats,
  timeZone,
  appName,
}: {
  contactName: string
  destination: string
  departsAt: Date
  seats: number
  timeZone: string
  appName: string
}): string {
  const who = seats === 1 ? 'Soy 1.' : `Somos ${seats}.`
  return `Hola ${firstName(contactName)}, vi en ${appName} tu viaje a ${destination} del ${longDate(departsAt, timeZone)} a las ${shortTime(departsAt, timeZone)}. ¿Me puedo sumar? ${who}`
}
