'use client'

import { DriverFields, EMPTY_DRIVER_FIELDS } from '@/components/forms/driver-fields'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import type { Service } from '@/lib/data/types'
import { registerDriver } from './actions'

// method="post": a submission before hydration must not put the driver's data in the URL.
export function SignupForm({ services }: { services: Service[] }) {
  const { result, onSubmit, pending } = useFormAction(registerDriver)
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  return (
    <form onSubmit={onSubmit} method="post" className="flex flex-col gap-6">
      <DriverFields services={services} values={EMPTY_DRIVER_FIELDS} errors={errors} />
      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="consent"
            className="mt-1 size-5"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? 'consent-error' : undefined}
          />
          <span>Acepto que mi nombre, foto, teléfono, vehículo y servicios se publiquen en el sitio cuando aprueben mi perfil.</span>
        </label>
        {errors.consent ? (
          <p id="consent-error" className="text-sm font-medium text-red-700 dark:text-red-400">
            {errors.consent}
          </p>
        ) : null}
      </div>
      <ResultNotice result={result} />
      <SubmitButton pending={pending} pendingLabel="Enviando…">
        Enviar mi registro
      </SubmitButton>
    </form>
  )
}
