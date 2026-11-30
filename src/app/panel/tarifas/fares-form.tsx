'use client'

import { Field } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import { fareAge } from '@/lib/domain/fares'
import { ageText, formatPrice, priceInputText } from '@/lib/domain/format'
import { FARE_NOTE_MAX_LENGTH, noteFieldName, priceFieldName } from '@/lib/validation/fare-fields'
import { saveFares } from './actions'

export type FareRow = {
  destinationId: string
  name: string
  basePrice: number | null
  own: { price: number; note: string | null; updatedAt: string } | null
}

/** Age of the own fare (spec 8.3), or what the public profile shows when the field is empty. */
function priceHint(row: FareRow, now: Date): string {
  if (row.own) {
    const age = fareAge(row.own.updatedAt, now)
    return age.stale ? `${ageText(age.days)} · Puede estar desactualizada` : ageText(age.days)
  }
  return row.basePrice !== null
    ? `Vacío: se muestra la tarifa de referencia (${formatPrice(row.basePrice)}).`
    : 'Vacío: se muestra "Consultar".'
}

/**
 * One group per destination. `now` comes from the server (ISO), so the fare age is computed without
 * reading the time during render. method="post": a submission before hydration keeps the prices out of the URL.
 */
export function FaresForm({ rows, now, disabled }: { rows: FareRow[]; now: string; disabled: boolean }) {
  const { result, version, onSubmit, pending } = useFormAction(saveFares)
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}
  const reference = new Date(now)
  return (
    <form key={version} onSubmit={onSubmit} method="post" className="flex flex-col gap-6">
      <fieldset disabled={disabled} className="flex flex-col gap-6">
        <div className="grid gap-6 @2xl:grid-cols-2">
          {rows.map((row) => (
            <fieldset key={row.destinationId} className="flex flex-col gap-3 rounded-3xl bg-surface p-5 shadow-card">
              <legend className="px-1 font-semibold">{row.name}</legend>
              <Field
                label="Tu precio"
                name={priceFieldName(row.destinationId)}
                inputMode="numeric"
                autoComplete="off"
                defaultValue={row.own ? priceInputText(row.own.price) : ''}
                hint={priceHint(row, reference)}
                error={errors[priceFieldName(row.destinationId)]}
              />
              <Field
                label="Nota (opcional)"
                name={noteFieldName(row.destinationId)}
                autoComplete="off"
                maxLength={FARE_NOTE_MAX_LENGTH}
                defaultValue={row.own?.note ?? ''}
                error={errors[noteFieldName(row.destinationId)]}
              />
            </fieldset>
          ))}
        </div>
        <ResultNotice
          result={result}
          success={result?.ok && result.data.changed > 0 ? 'Guardamos tus tarifas.' : 'No había cambios para guardar.'}
        />
        <SubmitButton pending={pending}>Guardar tarifas</SubmitButton>
      </fieldset>
    </form>
  )
}
