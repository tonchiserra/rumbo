'use client'

import { useActionState, useOptimistic, useRef } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import type { ActionResult } from '@/lib/actions/result'
import { cancelRide, updateSeats } from './actions'

const STEP = 'flex size-11 items-center justify-center rounded-full border border-accent text-xl text-accent disabled:opacity-40'

/**
 * Seats stepper and cancellation with confirmation in a native <dialog> (spec 10.1). The new number of
 * seats shows at once (useOptimistic, set inside the action) and rolls back on its own if the action fails.
 */
export function RideControls({
  rideId,
  availableSeats,
  totalSeats,
  summary,
}: {
  rideId: string
  availableSeats: number
  totalSeats: number
  /** "a Rosario del lunes 30 de noviembre a las 07:00", for the confirmation. */
  summary: string
}) {
  const [seats, setSeats] = useOptimistic(availableSeats)
  const [seatsResult, seatsAction, seatsPending] = useActionState(async (previous: ActionResult | null, form: FormData) => {
    const value = Number(form.get('availableSeats'))
    if (Number.isInteger(value)) setSeats(value)
    return updateSeats(previous, form)
  }, null)
  const [cancelResult, cancelAction] = useActionState(cancelRide, null)
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = `cancel-${rideId}`

  return (
    <div className="flex flex-col gap-3">
      <form action={seatsAction} className="flex items-center gap-3">
        <input type="hidden" name="rideId" value={rideId} />
        <button
          type="submit"
          name="availableSeats"
          value={seats - 1}
          disabled={seats <= 0 || seatsPending}
          aria-label="Quitar un lugar libre"
          className={STEP}
        >
          <span aria-hidden="true">−</span>
        </button>
        <output aria-live="polite" className="flex-1 text-center">
          {seats} de {totalSeats} lugares libres
        </output>
        <button
          type="submit"
          name="availableSeats"
          value={seats + 1}
          disabled={seats >= totalSeats || seatsPending}
          aria-label="Sumar un lugar libre"
          className={STEP}
        >
          <span aria-hidden="true">+</span>
        </button>
      </form>
      <ResultNotice result={seatsResult} />

      <button type="button" onClick={() => dialog.current?.showModal()} className="h-11 rounded-lg border border-black/15 px-4">
        Cancelar viaje
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto max-w-sm rounded-2xl bg-background p-6 text-foreground backdrop:bg-black/40"
      >
        <h3 id={titleId} className="text-lg font-semibold">
          ¿Cancelar el viaje {summary}?
        </h3>
        <p className="mt-2 text-sm">Deja de aparecer en el sitio. Si alguien ya reservó, avisale por WhatsApp.</p>
        <form action={cancelAction} className="mt-4 flex flex-col gap-2">
          <input type="hidden" name="rideId" value={rideId} />
          <SubmitButton pendingLabel="Cancelando…">Sí, cancelar viaje</SubmitButton>
          <button type="button" onClick={() => dialog.current?.close()} className="h-11 rounded-lg px-4 underline">
            Volver
          </button>
        </form>
        <ResultNotice result={cancelResult} />
      </dialog>
    </div>
  )
}
