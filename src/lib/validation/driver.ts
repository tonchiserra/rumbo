import { z } from 'zod'
import { normalizeArPhone } from '@/lib/domain/phone'
import { slugify } from '@/lib/domain/slug'
import { formChecked, formText, formTexts } from './form-data'
import { optionalText } from './price'

/** Data edited by the driver (plan 3) and by the admin when adding a driver (plan 4). */
export type DriverData = {
  name: string
  /** Already E.164. */
  phone: string
  /** Already E.164, always mobile. null when it is the same as the phone (spec 7: null means "use the phone"). */
  whatsapp: string | null
  bio: string | null
  vehicleMake: string | null
  vehicleModel: string | null
  vehicleColor: string | null
  vehicleSeats: number | null
  /** Catalog slugs, without repeats. */
  services: string[]
}

/**
 * FormData field names that readDriverForm reads. The same keys as DriverData, plus phoneIsMobile.
 * Field errors (failureFromZod) are keyed by these names. Empty optional fields become null.
 */
export const DRIVER_FORM_FIELDS = {
  name: 'name',
  phone: 'phone',
  phoneIsMobile: 'phoneIsMobile', // "¿Es celular?" checkbox: present ('on') when checked
  whatsapp: 'whatsapp',
  bio: 'bio',
  vehicleMake: 'vehicleMake',
  vehicleModel: 'vehicleModel',
  vehicleColor: 'vehicleColor',
  vehicleSeats: 'vehicleSeats',
  services: 'services', // one checkbox per catalog slug
} as const

const SERVICE_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const PHONE_MESSAGE = 'Revisá el teléfono: escribilo con la característica, por ejemplo 3476 15 123456.'
const WHATSAPP_MESSAGE = 'Revisá el WhatsApp: tiene que ser un celular con la característica.'

function isPhone(text: string): boolean {
  return normalizeArPhone(text, { mobile: true }) !== null || normalizeArPhone(text, { mobile: false }) !== null
}

const driverFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Escribí tu nombre y apellido.')
    .max(80, 'El nombre puede tener hasta 80 caracteres.')
    .refine((name) => slugify(name).length > 0, 'El nombre tiene que tener letras.'),
  phone: z.string().trim().min(1, 'Escribí tu teléfono.').refine(isPhone, PHONE_MESSAGE),
  phoneIsMobile: z.boolean(),
  whatsapp: z
    .string()
    .trim()
    .refine((text) => text === '' || normalizeArPhone(text, { mobile: true }) !== null, WHATSAPP_MESSAGE),
  bio: optionalText(500, 'La presentación puede tener hasta 500 caracteres.'),
  vehicleMake: optionalText(40, 'La marca puede tener hasta 40 caracteres.'),
  vehicleModel: optionalText(40, 'El modelo puede tener hasta 40 caracteres.'),
  vehicleColor: optionalText(30, 'El color puede tener hasta 30 caracteres.'),
  vehicleSeats: z
    .string()
    .trim()
    .refine((text) => text === '' || (/^\d{1,2}$/.test(text) && Number(text) >= 1 && Number(text) <= 20), 'Los lugares van de 1 a 20.')
    .transform((text) => (text === '' ? null : Number(text))),
  services: z.array(z.string().regex(SERVICE_SLUG, 'Elegí servicios de la lista.')).max(20, 'Elegí servicios de la lista.'),
})

/** Validates the raw form values and normalizes the phones (spec 8.6). */
export const driverDataSchema: z.ZodType<DriverData> = driverFormSchema.transform((raw, ctx) => {
  const phone = normalizeArPhone(raw.phone, { mobile: raw.phoneIsMobile })
  const whatsapp = raw.whatsapp === '' ? null : normalizeArPhone(raw.whatsapp, { mobile: true })
  if (!phone) {
    ctx.addIssue({ code: 'custom', path: ['phone'], message: PHONE_MESSAGE })
    return z.NEVER
  }
  return {
    name: raw.name,
    phone,
    whatsapp: whatsapp === phone ? null : whatsapp,
    bio: raw.bio,
    vehicleMake: raw.vehicleMake,
    vehicleModel: raw.vehicleModel,
    vehicleColor: raw.vehicleColor,
    vehicleSeats: raw.vehicleSeats,
    services: [...new Set(raw.services)],
  }
})

/** Turns the driver form's FormData (DRIVER_FORM_FIELDS, `<DriverFields>` renders them) into DriverData. */
export function readDriverForm(form: FormData): ReturnType<typeof driverDataSchema.safeParse> {
  const F = DRIVER_FORM_FIELDS
  return driverDataSchema.safeParse({
    name: formText(form, F.name),
    phone: formText(form, F.phone),
    phoneIsMobile: formChecked(form, F.phoneIsMobile),
    whatsapp: formText(form, F.whatsapp),
    bio: formText(form, F.bio),
    vehicleMake: formText(form, F.vehicleMake),
    vehicleModel: formText(form, F.vehicleModel),
    vehicleColor: formText(form, F.vehicleColor),
    vehicleSeats: formText(form, F.vehicleSeats),
    services: formTexts(form, F.services),
  })
}
