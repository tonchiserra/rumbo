import { z } from 'zod'
import { isValidMonth } from '@/lib/domain/calendar'
import { MAX_PRICE, parsePrice } from './price'

/** Same limit as the fares_price_range CHECK (one constant for the driver's fares and the admin's). */
export { MAX_PRICE }

export const idSchema = z.uuid({ error: 'Identificador inválido.' })

export const monthSchema = z.string({ error: 'Mes inválido.' }).refine(isValidMonth, 'Mes inválido.')

export const directionSchema = z.enum(['up', 'down'], { error: 'Dirección inválida.' })

/** A slot of the duty grid and who covers it (null clears it). */
export const dutyAssignmentSchema = z.object({
  date: z.iso.date({ error: 'Fecha inválida.' }),
  period: z.enum(['day', 'night'], { error: 'Turno inválido.' }),
  driverId: z.uuid({ error: 'Conductor inválido.' }).nullable(),
})

export type DutyAssignment = z.infer<typeof dutyAssignmentSchema>

/** Same limits as the destinations_name_length CHECK. */
export const destinationNameSchema = z
  .string({ error: 'Escribí el nombre del destino.' })
  .trim()
  .min(2, 'Escribí al menos 2 letras.')
  .max(60, 'Usá hasta 60 caracteres.')

/** Whole pesos, read with the same parsePrice as the driver's fares: "45000", "45.000" and "$ 45.000". */
export const priceSchema = z
  .string({ error: 'Escribí el precio.' })
  .trim()
  .min(1, 'Escribí el precio.')
  .transform((text, ctx) => {
    const value = parsePrice(text)
    if (value === null) {
      ctx.addIssue({ code: 'custom', message: 'Escribí el precio en pesos, solo números.' })
      return z.NEVER
    }
    return value
  })
  .pipe(
    z
      .number()
      .int()
      .min(1, 'El precio tiene que ser mayor a cero.')
      .max(MAX_PRICE, 'El precio es demasiado alto.'),
  )

export function readDestinationForm(form: FormData) {
  return z.object({ name: destinationNameSchema }).safeParse({ name: form.get('name') })
}

export function readBaseFareForm(form: FormData) {
  return z.object({ price: priceSchema }).safeParse({ price: form.get('price') })
}
