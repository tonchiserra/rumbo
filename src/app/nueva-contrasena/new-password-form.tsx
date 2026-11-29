'use client'

import { useActionState } from 'react'
import { Field } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import type { ActionResult } from '@/lib/actions/result'
import { AUTH_FORM_FIELDS, failedFields, PASSWORD_HINT } from '@/lib/auth/forms'
import { updatePassword } from './actions'

export function NewPasswordForm() {
  const [result, action] = useActionState<ActionResult | null, FormData>(updatePassword, null)
  const errors = failedFields(result)

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="Contraseña nueva"
        name={AUTH_FORM_FIELDS.password}
        type="password"
        autoComplete="new-password"
        required
        hint={PASSWORD_HINT}
        error={errors[AUTH_FORM_FIELDS.password]}
      />
      <Field
        label="Repetí la contraseña nueva"
        name={AUTH_FORM_FIELDS.confirmPassword}
        type="password"
        autoComplete="new-password"
        required
        error={errors[AUTH_FORM_FIELDS.confirmPassword]}
      />
      <ResultNotice result={result} />
      <SubmitButton pendingLabel="Guardando…">Guardar contraseña</SubmitButton>
    </form>
  )
}
