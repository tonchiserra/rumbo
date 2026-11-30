'use client'

import { useId } from 'react'
import { Field, SelectField, TextAreaField } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import { MAX_CARPOOL_SEATS } from '@/lib/validation/carpool'
import { publishCarpool } from './actions'

export type CarpoolDefaults = { origin: string; contactName: string; contactPhone: string }

const SEATS = Array.from({ length: MAX_CARPOOL_SEATS }, (_, index) => index + 1)

/**
 * The trip (where, when, how many seats, the contribution to share costs) and the contact people will
 * write to. `dates` come from the server (the next 30 days, in the town's time zone). It keeps what was
 * typed after an error and starts over after publishing.
 */
export function CarpoolForm({
  town,
  dates,
  defaults,
}: {
  town: string
  dates: { value: string; label: string }[]
  defaults: CarpoolDefaults
}) {
  const { result, version, onSubmit, pending } = useFormAction(publishCarpool)
  const consentErrorId = useId()
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  return (
    <form key={version} onSubmit={onSubmit} method="post" className="flex flex-col gap-4">
      <input type="hidden" name="town" value={town} />
      <ResultNotice result={result} success="¡Listo! Publicamos tu viaje: ya aparece en Viajes." />

      <Field label="Salís de" name="origin" defaultValue={defaults.origin} required maxLength={80} error={errors.origin} />
      <Field label="Vas a" name="destination" required maxLength={80} placeholder="Rosario" error={errors.destination} />
      <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-3">
        <SelectField label="Fecha" name="date" required error={errors.date}>
          {dates.map((date) => (
            <option key={date.value} value={date.value}>
              {date.label}
            </option>
          ))}
        </SelectField>
        <Field label="Hora" name="time" type="time" required error={errors.time} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Lugares libres" name="totalSeats" defaultValue="3" error={errors.totalSeats}>
          {SEATS.map((seats) => (
            <option key={seats} value={seats}>
              {seats}
            </option>
          ))}
        </SelectField>
        <Field
          label="Aporte por persona"
          name="contribution"
          inputMode="numeric"
          placeholder="A convenir"
          hint="Para nafta y peajes."
          error={errors.contribution}
        />
      </div>
      <Field label="Punto de encuentro" name="meetingPoint" maxLength={120} placeholder="Opcional" error={errors.meetingPoint} />
      <TextAreaField label="Notas" name="notes" maxLength={300} rows={2} placeholder="Opcional: equipaje, mascotas, a qué hora volvés…" error={errors.notes} />

      <fieldset className="flex flex-col gap-4 rounded-3xl bg-background/60 p-4">
        <legend className="sr-only">Contacto</legend>
        <p className="text-sm font-semibold">Cómo te contactan</p>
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
          <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0 accent-accent" aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? consentErrorId : undefined} />
          <span>Acepto que mi nombre y mi WhatsApp se muestren con este viaje, para que me escriban quienes quieran sumarse.</span>
        </label>
        {errors.consent ? (
          <p id={consentErrorId} className="text-sm font-medium text-red-700 dark:text-red-400">
            {errors.consent}
          </p>
        ) : null}
      </fieldset>

      <SubmitButton pending={pending} pendingLabel="Publicando…" fullWidth>
        Publicar viaje
      </SubmitButton>
    </form>
  )
}
