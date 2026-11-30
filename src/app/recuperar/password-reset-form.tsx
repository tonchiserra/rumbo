'use client'

import { useActionState } from 'react'
import { Field } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { AUTH_FORM_FIELDS, failedFields, INITIAL_AUTH_FORM_STATE } from '@/lib/auth/forms'
import { requestPasswordReset } from './actions'

export function PasswordResetForm() {
  const [state, action] = useActionState(requestPasswordReset, INITIAL_AUTH_FORM_STATE)
  const errors = failedFields(state.result)
  const sent = state.result?.ok === true

  return (
    <>
      {/* Always in the page, so screen readers announce the message when it appears. */}
      <div role="status">
        {sent ? (
          <div className="flex flex-col gap-2 rounded-2xl bg-green-50 px-4 py-3 text-green-900 dark:bg-green-950 dark:text-green-200">
            <p className="font-medium">
              Si {state.email} tiene una cuenta, te mandamos un mail con un enlace para elegir una contraseña nueva.
            </p>
            <p className="text-sm">El enlace vence en 1 hora. Si no te llega en unos minutos, revisá la carpeta de spam.</p>
          </div>
        ) : null}
      </div>
      {sent ? null : (
        <form action={action} className="flex flex-col gap-4">
          <Field
            label="Email"
            name={AUTH_FORM_FIELDS.email}
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
            error={errors[AUTH_FORM_FIELDS.email]}
          />
          <ResultNotice result={state.result} />
          <SubmitButton pendingLabel="Mandando…">Mandar enlace</SubmitButton>
        </form>
      )}
    </>
  )
}
