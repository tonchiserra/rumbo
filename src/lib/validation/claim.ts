import { z } from 'zod'
import { formChecked, formText } from './form-data'

/** create_invitation() returns 32 random bytes in base64url without padding: 43 characters. */
const INVITATION_TOKEN = /^[A-Za-z0-9_-]{43}$/

export function isInvitationToken(value: unknown): value is string {
  return typeof value === 'string' && INVITATION_TOKEN.test(value)
}

const claimSchema = z.object({
  token: z.string().regex(INVITATION_TOKEN, 'El enlace de la invitación está incompleto.'),
  consent: z.boolean().refine((value) => value, 'Para tomar tu perfil tenés que aceptar que se publiquen tus datos.'),
})

/** Claim form: the token (hidden field) and the consent checkbox (spec 8.5). */
export function readClaimForm(form: FormData) {
  return claimSchema.safeParse({ token: formText(form, 'token'), consent: formChecked(form, 'consent') })
}
