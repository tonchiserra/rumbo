'use client'

import { useActionState } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { claimInvitation } from './actions'

/** A short form: `<form action>` works before hydration too (decision 8). The consent is checked on the server. */
export function ClaimForm({ token }: { token: string }) {
  const [result, formAction] = useActionState(claimInvitation, null)
  const consentError = result && !result.ok ? result.error.fields?.consent : undefined
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="consent"
            className="mt-1 size-5 shrink-0"
            aria-invalid={consentError ? true : undefined}
            aria-describedby={consentError ? 'consent-error' : undefined}
          />
          <span>Acepto que mi nombre, foto, teléfono, vehículo y servicios se publiquen en el sitio.</span>
        </label>
        {consentError ? (
          <p id="consent-error" className="text-sm font-medium text-red-700 dark:text-red-400">
            {consentError}
          </p>
        ) : null}
      </div>
      <ResultNotice result={result} />
      <SubmitButton pendingLabel="Tomando tu perfil…">Sí, soy yo: tomar mi perfil</SubmitButton>
    </form>
  )
}
