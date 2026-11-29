'use client'

import { addDestination } from '@/app/admin/tarifas/actions'
import { Field } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import { fieldError } from '@/lib/forms/form-values'
import { buttonClass } from './styles'

/** A new destination goes last; its base fare is loaded in its card. */
export function AddDestinationForm() {
  // A failed submission keeps what was typed; `version` grows on success and remounts the field empty.
  const { result, version, onSubmit, pending } = useFormAction<{ id: string }>((_previous, form) => addDestination(form))
  return (
    <form onSubmit={onSubmit} method="post" aria-label="Agregar destino" className="flex flex-col gap-2">
      <Field
        key={version}
        label="Nombre del destino"
        name="name"
        required
        maxLength={60}
        autoComplete="off"
        error={fieldError(result, 'name')}
      />
      <SubmitButton pending={pending} pendingLabel="Agregando…" className={buttonClass('primary')}>
        Agregar destino
      </SubmitButton>
      <ResultNotice result={result} success="Destino agregado. Ahora cargale la tarifa base." />
    </form>
  )
}
