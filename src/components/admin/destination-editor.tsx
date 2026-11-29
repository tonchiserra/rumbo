'use client'

import { useId } from 'react'
import { moveDestination, removeBaseFare, renameDestination, saveBaseFare } from '@/app/admin/tarifas/actions'
import { Field } from '@/components/forms/field'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import type { AdminDestination } from '@/lib/admin/mappers'
import { formatPrice, priceInputText } from '@/lib/domain/format'
import { fieldError } from '@/lib/forms/form-values'
import { ActionButton } from './action-button'
import { buttonClass } from './styles'

/** One destination: its order, its base fare (spec 8.3) and its name. */
export function DestinationEditor({
  destination,
  isFirst,
  isLast,
  age,
}: {
  destination: AdminDestination
  isFirst: boolean
  isLast: boolean
  /** "Actualizado hace X días", computed on the server: the client never reads the time during render. */
  age: { text: string; stale: boolean } | null
}) {
  const titleId = useId()
  // A failed submission keeps what was typed. The key remounts a field with the saved value after a
  // success (`version`) or when the saved value changes (another action re-rendered the page).
  const fare = useFormAction((_previous, form) => saveBaseFare(destination.id, form))
  const rename = useFormAction((_previous, form) => renameDestination(destination.id, form))
  const savedPrice = destination.baseFare ? priceInputText(destination.baseFare.price) : ''

  return (
    <article aria-labelledby={titleId} className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 id={titleId} className="pt-2 font-semibold">
          {destination.name}
        </h3>
        <div className="flex gap-2">
          <ActionButton
            run={() => moveDestination(destination.id, 'up')}
            label="Subir"
            labelSuffix={destination.name}
            disabled={isFirst}
          />
          <ActionButton
            run={() => moveDestination(destination.id, 'down')}
            label="Bajar"
            labelSuffix={destination.name}
            disabled={isLast}
          />
        </div>
      </div>

      <div className="text-sm">
        {destination.baseFare ? (
          <p>
            Tarifa base: <strong>{formatPrice(destination.baseFare.price)}</strong>
            {age ? ` · ${age.text}` : ''}
          </p>
        ) : (
          <p>Todavía no tiene tarifa base: en el sitio dice «Consultar».</p>
        )}
        {age?.stale ? <p className="font-medium">Puede estar desactualizada</p> : null}
      </div>

      {/* method="post": a submission before hydration must not put the price in the URL. */}
      <form onSubmit={fare.onSubmit} method="post" className="flex flex-col gap-2">
        <Field
          key={`${fare.version}:${savedPrice}`}
          label="Tarifa base (en pesos)"
          name="price"
          inputMode="numeric"
          autoComplete="off"
          required
          defaultValue={savedPrice}
          error={fieldError(fare.result, 'price')}
        />
        <SubmitButton pending={fare.pending} pendingLabel="Guardando…" className={buttonClass('primary')}>
          Guardar
          <span className="sr-only"> la tarifa base de {destination.name}</span>
        </SubmitButton>
        <ResultNotice result={fare.result} success="Tarifa guardada." />
      </form>

      {destination.baseFare ? (
        <ActionButton
          run={() => removeBaseFare(destination.id)}
          label="Quitar tarifa base"
          labelSuffix={`de ${destination.name}`}
          tone="danger"
          confirm={{
            title: `¿Quitar la tarifa base de ${destination.name}?`,
            description:
              'En el sitio va a decir «Consultar» hasta que cargues otra. Las tarifas propias de los conductores no cambian.',
            confirmLabel: 'Quitar',
          }}
        />
      ) : null}

      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm underline">
          Cambiar el nombre<span className="sr-only"> de {destination.name}</span>
        </summary>
        <form onSubmit={rename.onSubmit} method="post" className="mt-2 flex flex-col gap-2">
          <Field
            key={`${rename.version}:${destination.name}`}
            label="Nombre del destino"
            name="name"
            required
            maxLength={60}
            autoComplete="off"
            defaultValue={destination.name}
            error={fieldError(rename.result, 'name')}
          />
          <SubmitButton pending={rename.pending} pendingLabel="Guardando…" className={buttonClass('neutral')}>
            Guardar nombre
            <span className="sr-only"> de {destination.name}</span>
          </SubmitButton>
          <ResultNotice result={rename.result} success="Nombre actualizado." />
        </form>
      </details>
    </article>
  )
}
