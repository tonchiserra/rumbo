import { z } from 'zod'
import { MAX_RIDE_SEATS } from '@/lib/domain/shared-rides'
import { minutesFromTime } from '@/lib/domain/shifts'
import { instantFromLocal } from '@/lib/domain/time-zone'
import { formText, formTexts } from './form-data'
import { optionalText, priceField } from './price'

export type NewSharedRide = {
  origin: string
  destination: string
  departsAt: string
  totalSeats: number
  pricePerPerson: number
  meetingPoint: string | null
  notes: string | null
}

export type PublishContext = {
  timeZone: string
  now: Date
  /** The dates offered in the form (publishDates): any other date is rejected. */
  allowedDates: readonly string[]
}

const seatsField = (min: number, message: string) =>
  z
    .string()
    .trim()
    .refine((text) => /^\d{1,2}$/.test(text) && Number(text) >= min && Number(text) <= MAX_RIDE_SEATS, message)
    .transform(Number)

// Text limits: the CHECKs of shared_rides (origin and destination 2 to 80, meeting point 120, notes 300).
const rideFormSchema = z.object({
  origin: z.string().trim().min(2, 'Escribí de dónde sale.').max(80, 'El origen puede tener hasta 80 caracteres.'),
  destination: z.string().trim().min(2, 'Escribí a dónde va.').max(80, 'El destino puede tener hasta 80 caracteres.'),
  // <input type="time"> sends HH:MM (HH:MM:SS when it has a step under a minute).
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Elegí la hora de salida.'),
  dates: z.array(z.string()).min(1, 'Elegí al menos una fecha.'),
  totalSeats: seatsField(1, `Los lugares van de 1 a ${MAX_RIDE_SEATS}.`),
  price: priceField,
  meetingPoint: optionalText(120, 'El punto de encuentro puede tener hasta 120 caracteres.'),
  notes: optionalText(300, 'Las notas pueden tener hasta 300 caracteres.'),
})

/** One ride per chosen date (spec 8.4), each one leaving at the same local time. */
export function sharedRideSchema({ timeZone, now, allowedDates }: PublishContext): z.ZodType<NewSharedRide[]> {
  return rideFormSchema.transform((raw, ctx) => {
    const dates = [...new Set(raw.dates)].sort()
    if (dates.some((date) => !allowedDates.includes(date))) {
      ctx.addIssue({ code: 'custom', path: ['dates'], message: 'Elegí fechas de las próximas dos semanas.' })
      return z.NEVER
    }
    const minutes = minutesFromTime(raw.time)
    const departures = dates.map((date) => instantFromLocal(date, minutes, timeZone))
    if (departures.some((departsAt) => departsAt.getTime() <= now.getTime())) {
      ctx.addIssue({ code: 'custom', path: ['time'], message: 'Esa salida ya pasó. Cambiá la hora o sacá la fecha de hoy.' })
      return z.NEVER
    }
    return departures.map((departsAt) => ({
      origin: raw.origin,
      destination: raw.destination,
      departsAt: departsAt.toISOString(),
      totalSeats: raw.totalSeats,
      pricePerPerson: raw.price,
      meetingPoint: raw.meetingPoint,
      notes: raw.notes,
    }))
  })
}

/** Publish form fields: origin, destination, time, dates (one checkbox per date), totalSeats, price, meetingPoint, notes. */
export function readSharedRideForm(form: FormData, context: PublishContext) {
  return sharedRideSchema(context).safeParse({
    origin: formText(form, 'origin'),
    destination: formText(form, 'destination'),
    time: formText(form, 'time'),
    dates: formTexts(form, 'dates'),
    totalSeats: formText(form, 'totalSeats'),
    price: formText(form, 'price'),
    meetingPoint: formText(form, 'meetingPoint'),
    notes: formText(form, 'notes'),
  })
}

const seatsSchema = z.object({
  rideId: z.uuid('Viaje inválido.'),
  availableSeats: seatsField(0, `Los lugares libres van de 0 a ${MAX_RIDE_SEATS}.`),
})

/** Seats stepper: rideId and the new number of available seats. */
export function readSeatsForm(form: FormData) {
  return seatsSchema.safeParse({ rideId: formText(form, 'rideId'), availableSeats: formText(form, 'availableSeats') })
}

const rideIdSchema = z.object({ rideId: z.uuid('Viaje inválido.') })

export function readRideIdForm(form: FormData) {
  return rideIdSchema.safeParse({ rideId: formText(form, 'rideId') })
}
