'use client'

import { Field, TextAreaField } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import { MAX_RIDE_SEATS } from '@/lib/domain/shared-rides'
import { publishRides } from './actions'

export type RideDefaults = {
  origin: string
  destination: string
  time: string
  totalSeats: string
  price: string
  meetingPoint: string
  notes: string
}

function publishedText(count: number): string {
  return count === 1 ? 'Publicamos 1 viaje.' : `Publicamos ${count} viajes.`
}

/**
 * `dates` come from the server (today and the next 13 days, in the town's time zone).
 * method="post": a submission before hydration keeps the data out of the URL.
 */
export function PublishForm({ dates, defaults }: { dates: { value: string; label: string }[]; defaults: RideDefaults }) {
  const { result, version, onSubmit, pending } = useFormAction(publishRides)
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  return (
    <form key={version} onSubmit={onSubmit} method="post" className="flex flex-col gap-4">
      <Field label="Sale de" name="origin" defaultValue={defaults.origin} required maxLength={80} error={errors.origin} />
      <Field label="Va a" name="destination" defaultValue={defaults.destination} required maxLength={80} error={errors.destination} />
      <Field label="Hora de salida" name="time" type="time" defaultValue={defaults.time} required error={errors.time} />

      <fieldset aria-describedby={errors.dates ? 'dates-hint dates-error' : 'dates-hint'}>
        <legend className="mb-1 text-sm font-medium">Fechas</legend>
        <p id="dates-hint" className="mb-2 text-sm text-muted">
          Elegí una o varias: se publica un viaje por fecha.
        </p>
        <ul className="grid grid-cols-1 gap-1">
          {dates.map((date) => (
            <li key={date.value}>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" name="dates" value={date.value} className="size-5" />
                {date.label}
              </label>
            </li>
          ))}
        </ul>
        {errors.dates ? (
          <p id="dates-error" className="text-sm font-medium text-red-700 dark:text-red-400">
            {errors.dates}
          </p>
        ) : null}
      </fieldset>

      <Field
        label="Lugares"
        name="totalSeats"
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_RIDE_SEATS}
        defaultValue={defaults.totalSeats}
        required
        error={errors.totalSeats}
      />
      <Field
        label="Precio por persona"
        name="price"
        inputMode="numeric"
        autoComplete="off"
        defaultValue={defaults.price}
        required
        hint="En pesos, sin centavos (por ejemplo 12.000)."
        error={errors.price}
      />
      <Field
        label="Punto de encuentro (opcional)"
        name="meetingPoint"
        defaultValue={defaults.meetingPoint}
        maxLength={120}
        error={errors.meetingPoint}
      />
      <TextAreaField label="Notas (opcional)" name="notes" defaultValue={defaults.notes} maxLength={300} rows={2} error={errors.notes} />
      <ResultNotice result={result} success={result?.ok ? publishedText(result.data.ids.length) : undefined} />
      <SubmitButton pending={pending} pendingLabel="Publicando…">
        Publicar
      </SubmitButton>
    </form>
  )
}
