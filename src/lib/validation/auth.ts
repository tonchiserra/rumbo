import { z } from 'zod'
import { AUTH_FORM_FIELDS, PASSWORD_MIN_LENGTH } from '@/lib/auth/forms'
import { formText } from './form-data'

/*
 * Password rules. Supabase Auth enforces the same ones (supabase/config.jsonc:
 * minimum_password_length 10 and password_requirements "letters_digits"), so the form explains
 * them before Auth rejects the password.
 */

/** bcrypt reads at most 72 bytes: Supabase Auth rejects longer passwords. */
export const PASSWORD_MAX_BYTES = 72

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Escribí tu email.')
  .max(254, 'Revisá el email: es demasiado largo.')
  .pipe(z.email('Revisá el email: tiene que ser como nombre@ejemplo.com.'))

// Passwords are never trimmed: spaces are valid characters.
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `La contraseña tiene que tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`)
  .refine(
    (password) => new TextEncoder().encode(password).length <= PASSWORD_MAX_BYTES,
    'La contraseña es demasiado larga: usá hasta 72 caracteres.',
  )
  // Same character sets as Auth's "letters_digits": a-z or A-Z, and 0-9.
  .refine((password) => /[A-Za-z]/.test(password) && /[0-9]/.test(password), 'La contraseña tiene que tener letras y números.')

const newPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((values) => values.password === values.confirmPassword, {
    error: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  })

// Sign-in does not apply the password rules: it only checks that something was typed.
const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Escribí tu contraseña.'),
})

const signUpSchema = z.object({ email: emailSchema }).and(newPasswordSchema)

const passwordResetSchema = z.object({ email: emailSchema })

export type SignInData = z.infer<typeof signInSchema>
export type SignUpData = z.infer<typeof signUpSchema>

const fields = AUTH_FORM_FIELDS

export function readSignInForm(form: FormData) {
  return signInSchema.safeParse({ email: formText(form, fields.email), password: formText(form, fields.password) })
}

export function readSignUpForm(form: FormData) {
  return signUpSchema.safeParse({
    email: formText(form, fields.email),
    password: formText(form, fields.password),
    confirmPassword: formText(form, fields.confirmPassword),
  })
}

export function readPasswordResetForm(form: FormData) {
  return passwordResetSchema.safeParse({ email: formText(form, fields.email) })
}

export function readNewPasswordForm(form: FormData) {
  return newPasswordSchema.safeParse({
    password: formText(form, fields.password),
    confirmPassword: formText(form, fields.confirmPassword),
  })
}
