'use client'

import { useActionState } from 'react'
import { Field } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { AUTH_FORM_FIELDS, failedFields, INITIAL_AUTH_FORM_STATE } from '@/lib/auth/forms'
import { signInWithEmail } from './actions'

/** `returnTo` must already be a safe internal path (the action checks it again). */
export function SignInForm({ returnTo }: { returnTo: string | null }) {
  const [state, action] = useActionState(signInWithEmail, INITIAL_AUTH_FORM_STATE)
  const errors = failedFields(state.result)

  return (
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
        autoComplete="current-password"
        required
        error={errors[AUTH_FORM_FIELDS.password]}
      />
      <ResultNotice result={state.result} />
      <SubmitButton pendingLabel="Ingresando…">Ingresar</SubmitButton>
    </form>
  )
}
