'use client'

import { DriverFields, type DriverFieldValues } from '@/components/forms/driver-fields'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import type { Service } from '@/lib/data/types'
import { updateProfile } from './actions'

// method="post": a submission before hydration must not put the driver's data in the URL.
export function ProfileForm({
  services,
  values,
  disabled,
}: {
  services: Service[]
  values: DriverFieldValues
  disabled: boolean
}) {
  const { result, version, onSubmit, pending } = useFormAction(updateProfile)
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  return (
    <section aria-labelledby="data-title" className="flex flex-col gap-4">
      <h2 id="data-title" className="text-xl font-semibold">
        Mis datos
      </h2>
      {/* key: after a successful save the form starts over with the values the server normalized. */}
      <form key={version} onSubmit={onSubmit} method="post" className="flex flex-col gap-6">
        <fieldset disabled={disabled} className="flex flex-col gap-6">
          <DriverFields services={services} values={values} errors={errors} />
          <ResultNotice result={result} success="Guardamos tus datos." />
          <SubmitButton pending={pending}>Guardar cambios</SubmitButton>
        </fieldset>
      </form>
    </section>
  )
}
