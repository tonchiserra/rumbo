import { z } from 'zod'
import { normalizeArPhone } from '@/lib/domain/phone'
import { minutesFromTime } from '@/lib/domain/shifts'
import { instantFromLocal } from '@/lib/domain/time-zone'
import { formText } from './form-data'
import { optionalText, parsePrice } from './price'

/** Same limits as the CHECKs of public.carpools. */
export const MAX_CARPOOL_SEATS = 8
export const MAX_CONTRIBUTION = 200_000
/** How far ahead a private trip can be published. */
export const CARPOOL_WINDOW_DAYS = 30

export type NewCarpool = {
  origin: string
  destination: string
  departsAt: string
  totalSeats: number
  contribution: number | null
  meetingPoint: string | null
  notes: string | null
  contactName: string
  contactPhone: string
}

export type CarpoolContext = {
  timeZone: string
  now: Date
  /** The dates offered in the form: any other date is rejected. */
  allowedDates: readonly string[]
}

const CONTRIBUTION_MESSAGE = `Escribí el aporte en pesos, sin centavos, hasta $ ${MAX_CONTRIBUTION.toLocaleString('es-AR')}. Dejalo vacío si es a convenir.`

const carpoolFormSchema = z.object({
  origin: z.string().trim().min(2, 'Escribí de dónde salís.').max(80, 'El origen puede tener hasta 80 caracteres.'),
  destination: z.string().trim().min(2, 'Escribí a dónde vas.').max(80, 'El destino puede tener hasta 80 caracteres.'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elegí la fecha.'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Elegí la hora de salida.'),
  totalSeats: z
    .string()
    .trim()
    .refine((text) => /^\d$/.test(text) && Number(text) >= 1 && Number(text) <= MAX_CARPOOL_SEATS, `Los lugares van de 1 a ${MAX_CARPOOL_SEATS}.`)
    .transform(Number),
  contribution: z
    .string()
    .trim()
    .transform((text, ctx) => {
      if (text === '') return null
      const value = parsePrice(text)
      if (value === null || value < 1 || value > MAX_CONTRIBUTION) {
        ctx.addIssue({ code: 'custom', message: CONTRIBUTION_MESSAGE })
        return z.NEVER
      }
      return value
    }),
  meetingPoint: optionalText(120, 'El punto de encuentro puede tener hasta 120 caracteres.'),
  notes: optionalText(300, 'Las notas pueden tener hasta 300 caracteres.'),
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
  consent: z.literal('on', 'Para publicar tenés que aceptar que se muestren tu nombre y tu WhatsApp.'),
})

/** A private trip to share costs (spec "Carpools"): one date and time, the contact, and consent to show it. */
export function carpoolSchema({ timeZone, now, allowedDates }: CarpoolContext): z.ZodType<NewCarpool> {
  return carpoolFormSchema.transform((raw, ctx) => {
    if (!allowedDates.includes(raw.date)) {
      ctx.addIssue({ code: 'custom', path: ['date'], message: `Elegí una fecha de los próximos ${CARPOOL_WINDOW_DAYS} días.` })
      return z.NEVER
    }
    const departsAt = instantFromLocal(raw.date, minutesFromTime(raw.time), timeZone)
    if (departsAt.getTime() <= now.getTime()) {
      ctx.addIssue({ code: 'custom', path: ['time'], message: 'Esa salida ya pasó. Cambiá la hora o la fecha.' })
      return z.NEVER
    }
    return {
      origin: raw.origin,
      destination: raw.destination,
      departsAt: departsAt.toISOString(),
      totalSeats: raw.totalSeats,
      contribution: raw.contribution,
      meetingPoint: raw.meetingPoint,
      notes: raw.notes,
      contactName: raw.contactName,
      contactPhone: raw.contactPhone,
    }
  })
}

/** Form fields: origin, destination, date, time, totalSeats, contribution, meetingPoint, notes, contactName, contactPhone, consent. */
export function readCarpoolForm(form: FormData, context: CarpoolContext) {
  return carpoolSchema(context).safeParse({
    origin: formText(form, 'origin'),
    destination: formText(form, 'destination'),
    date: formText(form, 'date'),
    time: formText(form, 'time'),
    totalSeats: formText(form, 'totalSeats'),
    contribution: formText(form, 'contribution'),
    meetingPoint: formText(form, 'meetingPoint'),
    notes: formText(form, 'notes'),
    contactName: formText(form, 'contactName'),
    contactPhone: formText(form, 'contactPhone'),
    consent: formText(form, 'consent'),
  })
}
