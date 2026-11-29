'use client'

import { useActionState, useId, useState } from 'react'
import { createDriverInvitation } from '@/app/admin/conductores/actions'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import type { ActionResult } from '@/lib/actions/result'
import { APP_NAME } from '@/lib/config/app'
import { longDate } from '@/lib/domain/format'
import { claimUrl, invitationMessage, whatsAppShareLink } from '@/lib/domain/invitation'
import { buttonClass } from './styles'

type InvitationLink = { url: string; message: string; expiresAt: string }
type InvitationState = { link: InvitationLink | null; result: ActionResult<unknown> | null }

/**
 * Generates the invitation and shares it (spec 9.4 A). The link exists only in this component's state:
 * it is shown once and is lost on reload (decision 8). The database only keeps its hash.
 */
export function InvitationPanel({
  driverId,
  driverName,
  whatsappNumber,
  townName,
  timeZone,
  pendingUntil,
}: {
  driverId: string
  driverName: string
  whatsappNumber: string | null
  townName: string
  timeZone: string
  /** Expiry of an invitation that can still be claimed, if there is one. */
  pendingUntil: string | null
}) {
  const inputId = useId()
  const [copied, setCopied] = useState(false)
  const [state, formAction] = useActionState<InvitationState>(
    async () => {
      const result = await createDriverInvitation(driverId)
      if (!result.ok) return { link: null, result }
      // Read in the action, never during render: the claim page lives on this same origin.
      const url = claimUrl(window.location.origin, result.data.token)
      const message = invitationMessage({
        driverName,
        appName: APP_NAME,
        townName,
        url,
        expiresAt: new Date(result.data.expiresAt),
        timeZone,
      })
      return { link: { url, message, expiresAt: result.data.expiresAt }, result }
    },
    { link: null, result: null },
  )

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // No clipboard permission: the field is still there to select the link by hand.
      setCopied(false)
    }
  }

  const link = state.link
  if (link) {
    return (
      <div className="flex flex-col gap-2 rounded-xl bg-accent/5 p-3">
        <label htmlFor={inputId} className="text-sm font-medium">
          Enlace de invitación
        </label>
        <input
          id={inputId}
          readOnly
          value={link.url}
          onFocus={(event) => event.currentTarget.select()}
          className="h-11 rounded-lg border border-black/15 bg-background px-3 text-sm"
        />
        <p className="text-sm">
          Vence el {longDate(new Date(link.expiresAt), timeZone)}. Compartilo ahora: por seguridad no lo vamos a
          volver a mostrar.
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={whatsAppShareLink(whatsappNumber, link.message)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass('primary')}
          >
            Compartir por WhatsApp
          </a>
          <button type="button" onClick={() => void copy(link.url)} className={buttonClass('neutral')}>
            {copied ? 'Copiado' : 'Copiar enlace'}
          </button>
        </div>
        <p role="status" className="sr-only">
          {copied ? 'Enlace copiado' : ''}
        </p>
      </div>
    )
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      {pendingUntil ? (
        <p className="text-sm opacity-80">
          Tiene una invitación sin usar que vence el {longDate(new Date(pendingUntil), timeZone)}. Si generás otra, la
          anterior deja de servir.
        </p>
      ) : null}
      <SubmitButton className={buttonClass('primary')} pendingLabel="Generando…">
        {pendingUntil ? 'Generar una invitación nueva' : 'Generar invitación'}
        <span className="sr-only"> para {driverName}</span>
      </SubmitButton>
      <ResultNotice result={state.result} />
    </form>
  )
}
