import { z } from 'zod'
import { MAX_RIDE_REQUEST_PASSENGERS } from '@/lib/domain/ride-requests'
import { normalizeArPhone } from '@/lib/domain/phone'
import { formText } from './form-data'
import { optionalText } from './price'

export type NewRideRequest = {
  origin: string
  destination: string
  passengers: number
  notes: string | null
  contactName: string
  contactPhone: string
}

/** Same limits as the CHECKs of public.ride_requests and public.ride_request_contacts. */
const rideRequestSchema = z.object({
  origin: z
    .string()
    .trim()
    .min(3, 'Escribí la dirección donde te buscan.')
    .max(120, 'La dirección puede tener hasta 120 caracteres.'),
  destination: z
    .string()
    .trim()
    .min(3, 'Escribí a dónde vas.')
    .max(120, 'El destino puede tener hasta 120 caracteres.'),
  passengers: z
    .string()
    .trim()
    .refine(
      (text) => /^\d$/.test(text) && Number(text) >= 1 && Number(text) <= MAX_RIDE_REQUEST_PASSENGERS,
      `Pueden viajar de 1 a ${MAX_RIDE_REQUEST_PASSENGERS} personas.`,
    )
    .transform(Number),
  notes: optionalText(200, 'La nota puede tener hasta 200 caracteres.'),
  contactName: z.string().trim().min(2, 'Escribí tu nombre.').max(80, 'El nombre puede tener hasta 80 caracteres.'),
  contactPhone: z
    .string()
    .trim()
    .transform((text, ctx) => {
      const phone = normalizeArPhone(text, { mobile: true })
      if (!phone) {
        ctx.addIssue({ code: 'custom', message: 'Revisá el WhatsApp: tiene que ser un celular con la característica, por ejemplo 3476 15 123456.' })
        return z.NEVER
      }
      return phone
    }),
  consent: z.literal('on', 'Para pedir el viaje tenés que aceptar que el conductor vea tu nombre y tu WhatsApp.'),
})

/** Form fields: origin, destination, passengers, notes, contactName, contactPhone, consent. */
export function readRideRequestForm(form: FormData) {
  return rideRequestSchema
    .transform(({ origin, destination, passengers, notes, contactName, contactPhone }): NewRideRequest => ({
      origin,
      destination,
      passengers,
      notes,
      contactName,
      contactPhone,
    }))
    .safeParse({
      origin: formText(form, 'origin'),
      destination: formText(form, 'destination'),
      passengers: formText(form, 'passengers'),
      notes: formText(form, 'notes'),
      contactName: formText(form, 'contactName'),
      contactPhone: formText(form, 'contactPhone'),
      consent: formText(form, 'consent'),
    })
}

const requestIdSchema = z.object({ requestId: z.uuid('No encontramos ese pedido. Recargá la página.') })

/** The hidden `requestId` of the accept and cancel forms. */
export function readRideRequestIdForm(form: FormData) {
  return requestIdSchema.safeParse({ requestId: formText(form, 'requestId') })
}

/** A request id from the URL (`/[town]/pedir/[id]`): anything else is a 404 without asking the database. */
export function isRideRequestId(value: string): boolean {
  return z.uuid().safeParse(value).success
}
