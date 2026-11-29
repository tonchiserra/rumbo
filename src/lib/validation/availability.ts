import { z } from 'zod'
import { AVAILABILITY_OPTIONS } from '@/lib/domain/availability'

/** The option buttons send `option` = 1h | 2h | 4h | until-shift-change; "Ya no estoy disponible" sends `off`. */
export const availabilityChoiceSchema = z.enum([...AVAILABILITY_OPTIONS, 'off'], { error: 'Elegí por cuánto tiempo.' })
export type AvailabilityChoice = z.infer<typeof availabilityChoiceSchema>

export function readAvailabilityForm(form: FormData) {
  return availabilityChoiceSchema.safeParse(form.get('option'))
}
