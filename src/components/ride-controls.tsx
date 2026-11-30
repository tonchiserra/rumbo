'use client'

import { useActionState, useOptimistic } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { Button } from '@/components/ui/button'
import { Dialog, useDialog } from '@/components/ui/dialog'
import type { ActionResult } from '@/lib/actions/result'

type FormAction = (previous: ActionResult | null, form: FormData) => Promise<ActionResult>

const STEP =
  'flex size-11 items-center justify-center rounded-full bg-accent text-xl font-semibold text-white transition-[scale] duration-150 ease-snappy motion-safe:active:scale-90 disabled:bg-line disabled:text-muted'

/**
 * Seats stepper and cancellation with confirmation in a native <dialog> (spec 10.1), for the driver's
 * shared rides and for private trips: the Server Actions come in as props (both read `rideId`, and
 * `availableSeats` for the stepper). The new number of seats shows at once (useOptimistic, set inside
 * the action) and rolls back on its own if the action fails.
 */
export function RideControls({
  rideId,
  availableSeats,
  totalSeats,
  summary,
  updateSeats,
  cancel,
  cancelHint = 'Deja de aparecer en el sitio. Si alguien ya reservó, avisale por WhatsApp.',
}: {
  rideId: string
  availableSeats: number
  totalSeats: number
  /** "a Rosario del lunes 30 de noviembre a las 07:00", for the confirmation. */
  summary: string
  updateSeats: FormAction
  cancel: FormAction
  cancelHint?: string
}) {
  const [seats, setSeats] = useOptimistic(availableSeats)
  const [seatsResult, seatsAction, seatsPending] = useActionState(async (previous: ActionResult | null, form: FormData) => {
    const value = Number(form.get('availableSeats'))
    if (Number.isInteger(value)) setSeats(value)
    return updateSeats(previous, form)
  }, null)
  const [cancelResult, cancelAction] = useActionState(cancel, null)
  const dialog = useDialog()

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
          <span
            key={seats}
            className="inline-block font-semibold transition-[opacity,translate] duration-150 ease-snappy starting:opacity-0 motion-safe:starting:translate-y-1"
          >
            {seats}
          </span>{' '}
          de {totalSeats} lugares libres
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

      <Button variant="secondary" onClick={dialog.open}>
        Cancelar viaje
      </Button>
      <Dialog
        controls={dialog}
        title={`¿Cancelar el viaje ${summary}?`}
        description={cancelHint}
      >
        <form action={cancelAction} className="flex flex-col gap-2">
          <input type="hidden" name="rideId" value={rideId} />
          <SubmitButton pendingLabel="Cancelando…" fullWidth>
            Sí, cancelar viaje
          </SubmitButton>
          <Button variant="ghost" fullWidth autoFocus onClick={() => dialog.close()}>
            Volver
          </Button>
        </form>
        <div className="mt-3">
          <ResultNotice result={cancelResult} />
        </div>
      </Dialog>
    </div>
  )
}
