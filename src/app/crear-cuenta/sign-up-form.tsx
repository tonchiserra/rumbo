'use client'

import { useActionState } from 'react'
import { Field } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { AUTH_FORM_FIELDS, failedFields, INITIAL_AUTH_FORM_STATE, PASSWORD_HINT } from '@/lib/auth/forms'
import { signUpWithEmail } from './actions'

/** `returnTo` must already be a safe internal path (the action checks it again). */
export function SignUpForm({ returnTo }: { returnTo: string | null }) {
  const [state, action] = useActionState(signUpWithEmail, INITIAL_AUTH_FORM_STATE)
  const errors = failedFields(state.result)
  const sent = state.result?.ok === true

  return (
    <>
      {/* Always in the page, so screen readers announce the message when it appears. */}
      <div role="status">
        {sent ? (
          <div className="flex flex-col gap-2 rounded-2xl bg-green-50 px-4 py-3 text-green-900 dark:bg-green-950 dark:text-green-200">
            <p className="font-medium">Te mandamos un mail a {state.email} para confirmar tu cuenta.</p>
            <p className="text-sm">
              Abrí el enlace del mail para terminar. Si no te llega en unos minutos, revisá la carpeta de spam.
            </p>
          </div>
        ) : null}
      </div>
      {sent ? null : (
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name={AUTH_FORM_FIELDS.returnTo} value={returnTo ?? ''} />
          <Field
            label="Email"
            name={AUTH_FORM_FIELDS.email}
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
            error={errors[AUTH_FORM_FIELDS.email]}
          />
          <Field
            label="Contraseña"
            name={AUTH_FORM_FIELDS.password}
            type="password"
            autoComplete="new-password"
            required
            hint={PASSWORD_HINT}
            error={errors[AUTH_FORM_FIELDS.password]}
          />
          <Field
            label="Repetí la contraseña"
            name={AUTH_FORM_FIELDS.confirmPassword}
            type="password"
            autoComplete="new-password"
            required
            error={errors[AUTH_FORM_FIELDS.confirmPassword]}
          />
          <ResultNotice result={state.result} />
          <SubmitButton pendingLabel="Creando la cuenta…">Crear cuenta</SubmitButton>
        </form>
      )}
    </>
  )
}
