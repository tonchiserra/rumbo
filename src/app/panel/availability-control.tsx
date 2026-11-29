'use client'

import { useActionState, useEffect, useOptimistic, useState } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import type { ActionResult } from '@/lib/actions/result'
import { computeAvailableUntil, isAvailabilityOption, type AvailabilityOption } from '@/lib/domain/availability'
import { shortTime } from '@/lib/domain/format'
import type { ShiftConfig } from '@/lib/domain/shifts'
import { updateAvailability } from './actions'

const OPTIONS: readonly { value: AvailabilityOption; label: string }[] = [
  { value: '1h', label: '1 hora' },
  { value: '2h', label: '2 horas' },
  { value: '4h', label: '4 horas' },
  { value: 'until-shift-change', label: 'Hasta el cambio de turno' },
]

const MAX_TIMEOUT_MS = 2_147_483_647
const BUTTON = 'flex h-11 items-center justify-center rounded-lg px-4 font-medium disabled:opacity-60'

/**
 * The server sends `availableUntil` (only if it is still in the future). The tap shows the new state at once
 * (useOptimistic) and rolls back on its own if the action fails. A timer marks the end without reading the
 * time during render.
 */
export function AvailabilityControl({ availableUntil, config }: { availableUntil: string | null; config: ShiftConfig }) {
  const [optimisticUntil, setOptimisticUntil] = useOptimistic(availableUntil)
  const [result, formAction, pending] = useActionState(async (previous: ActionResult | null, form: FormData) => {
    const option = form.get('option')
    if (option === 'off') setOptimisticUntil(null)
    else if (isAvailabilityOption(option)) setOptimisticUntil(computeAvailableUntil(option, new Date(), config).toISOString())
    return updateAvailability(previous, form)
  }, null)

  const [expired, setExpired] = useState<string | null>(null)
  useEffect(() => {
    if (!optimisticUntil) return
    const wait = Math.max(0, Date.parse(optimisticUntil) - Date.now())
    const timer = setTimeout(() => setExpired(optimisticUntil), Math.min(wait, MAX_TIMEOUT_MS))
    return () => clearTimeout(timer)
  }, [optimisticUntil])
  const until = optimisticUntil !== null && optimisticUntil !== expired ? optimisticUntil : null

  return (
    <section aria-labelledby="availability-title" className="flex flex-col gap-4">
      <h2 id="availability-title" className="text-lg font-semibold">
        Disponibilidad
      </h2>
      <p role="status" className="text-xl font-semibold">
        {until ? `Estás disponible hasta las ${shortTime(new Date(until), config.timeZone)}` : 'No estás disponible'}
      </p>
      <form action={formAction} className="flex flex-col gap-4">
        <fieldset disabled={pending} className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">Estoy disponible</legend>
          {OPTIONS.map(({ value, label }) => (
            <button key={value} type="submit" name="option" value={value} className={`${BUTTON} bg-accent text-white`}>
              {label}
            </button>
          ))}
        </fieldset>
        {until ? (
          <button
            type="submit"
            name="option"
            value="off"
            disabled={pending}
            className={`${BUTTON} border border-accent text-accent`}
          >
            Ya no estoy disponible
          </button>
        ) : null}
      </form>
      <ResultNotice result={result} />
    </section>
  )
}
