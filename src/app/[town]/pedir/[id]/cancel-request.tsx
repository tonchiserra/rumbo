'use client'

import { useActionState } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { Button } from '@/components/ui/button'
import { Dialog, useDialog } from '@/components/ui/dialog'
import { cancelRideRequest } from '../actions'

/**
 * "Cancelar pedido" with a confirmation in a native <dialog>. While searching it takes the request
 * off the drivers' list; after a driver accepted, `hint` reminds the passenger to tell them.
 */
export function CancelRequest({ requestId, label, hint }: { requestId: string; label: string; hint: string }) {
  const [result, action] = useActionState(cancelRideRequest, null)
  const dialog = useDialog()
  return (
    <>
      <Button variant="secondary" onClick={dialog.open}>
        {label}
      </Button>
      <Dialog controls={dialog} title="¿Cancelar el pedido?" description={hint}>
        <form action={action} className="flex flex-col gap-2">
          <input type="hidden" name="requestId" value={requestId} />
          <SubmitButton pendingLabel="Cancelando…" fullWidth>
            Sí, cancelar pedido
          </SubmitButton>
          <Button variant="ghost" fullWidth autoFocus onClick={() => dialog.close()}>
            Volver
          </Button>
        </form>
        <div className="mt-3">
          <ResultNotice result={result} />
        </div>
      </Dialog>
    </>
  )
}
