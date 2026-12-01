'use client'

import { useId } from 'react'
import { Field, TextAreaField } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import { Stepper } from '@/components/ui/stepper'
import { MAX_RIDE_REQUEST_PASSENGERS } from '@/lib/domain/ride-requests'
import { requestRide } from './actions'

export type RideRequestDefaults = { origin: string; destination: string; contactName: string; contactPhone: string }

/**
 * Where to pick the passenger up and where they go (free text: an address or a known place), how
 * many travel, a note, and the contact the driver who accepts will see. On success the action opens
 * the request's page; after an error the form keeps what was typed.
 */
export function RideRequestForm({ town, defaults }: { town: string; defaults: RideRequestDefaults }) {
  const { result, onSubmit, pending } = useFormAction(requestRide)
  const consentErrorId = useId()
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  return (
    <form onSubmit={onSubmit} method="post" className="flex flex-col gap-4">
      <input type="hidden" name="town" value={town} />
      <ResultNotice result={result} />

      <Field
        label="¿Dónde te buscamos?"
        name="origin"
        defaultValue={defaults.origin}
        required
        minLength={3}
        maxLength={120}
        autoComplete="street-address"
        placeholder="Calle y número, o un lugar conocido"
        error={errors.origin}
      />
      <Field
        label="¿A dónde vas?"
        name="destination"
        defaultValue={defaults.destination}
        required
        minLength={3}
        maxLength={120}
        placeholder="Hospital, la terminal, Rosario…"
        error={errors.destination}
      />
      <Stepper label="Pasajeros" name="passengers" min={1} max={MAX_RIDE_REQUEST_PASSENGERS} defaultValue={1} />
      {errors.passengers ? <p className="text-sm font-medium text-red-700 dark:text-red-400">{errors.passengers}</p> : null}
      <TextAreaField
        label="Nota para el conductor"
        name="notes"
        maxLength={200}
        rows={2}
        placeholder="Opcional: llevo valija, voy con una mascota, toco timbre en el 2.º B…"
        error={errors.notes}
      />

      <fieldset className="flex flex-col gap-4 rounded-3xl bg-background/60 p-4">
        <legend className="sr-only">Contacto</legend>
        <p className="text-sm font-semibold">Cómo te contacta el conductor</p>
        <Field label="Tu nombre" name="contactName" defaultValue={defaults.contactName} required maxLength={80} autoComplete="name" error={errors.contactName} />
        <Field
          label="Tu WhatsApp"
          name="contactPhone"
          type="tel"
          inputMode="tel"
          defaultValue={defaults.contactPhone}
          required
          autoComplete="tel"
          placeholder="3476 15 123456"
          error={errors.contactPhone}
        />
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="consent"
            required
            className="mt-0.5 size-5 shrink-0 accent-accent"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? consentErrorId : undefined}
          />
          <span>Acepto que el conductor que tome el pedido vea mi nombre y mi WhatsApp para contactarme.</span>
        </label>
        {errors.consent ? (
          <p id={consentErrorId} className="text-sm font-medium text-red-700 dark:text-red-400">
            {errors.consent}
          </p>
        ) : null}
      </fieldset>

      <SubmitButton pending={pending} pendingLabel="Enviando el pedido…" icon="car" fullWidth>
        Pedir remis
      </SubmitButton>
    </form>
  )
}
