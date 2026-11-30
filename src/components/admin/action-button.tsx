'use client'

import { useActionState } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { Button } from '@/components/ui/button'
import { Sheet, useDialog } from '@/components/ui/dialog'
import type { ActionResult } from '@/lib/actions/result'
import { TONE_VARIANT, type Tone } from './styles'

type Confirm = { title: string; description: string; confirmLabel: string }

type Props<T> = {
  /** Calls the Server Action, which checks everything again on the server. */
  run: () => Promise<ActionResult<T>>
  label: string
  /** Only for screen readers: "Aprobar" + "Ana Pérez" is read "Aprobar Ana Pérez". */
  labelSuffix?: string
  tone?: Tone
  disabled?: boolean
  /** Asks first in a sheet: for destructive actions or those that publish data. */
  confirm?: Confirm
  successText?: (data: T) => string
}

/**
 * One admin action with its pending state (SubmitButton uses useFormStatus) and its result.
 * On success the Server Action re-renders the page (updateTag or refresh), so this only shows errors
 * and, when given, a success text.
 */
export function ActionButton<T>({ run, label, labelSuffix, tone = 'neutral', disabled, confirm, successText }: Props<T>) {
  const sheet = useDialog()
  const [result, formAction] = useActionState<ActionResult<T> | null>(async () => {
    const outcome = await run()
    if (outcome.ok) sheet.close()
    return outcome
  }, null)

  const content = (
    <>
      {label}
      {labelSuffix ? <span className="sr-only"> {labelSuffix}</span> : null}
    </>
  )
  const success = result?.ok && successText ? successText(result.data) : undefined
  const variant = TONE_VARIANT[tone]

  if (!confirm) {
    return (
      <form action={formAction} className="flex flex-col gap-1">
        <SubmitButton variant={variant} size="sm" disabled={disabled}>
          {content}
        </SubmitButton>
        <ResultNotice result={result} success={success} />
      </form>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <Button variant={variant} size="sm" disabled={disabled} onClick={sheet.open}>
        {content}
      </Button>
      {result?.ok ? <ResultNotice result={result} success={success} /> : null}
      <Sheet controls={sheet} title={confirm.title} description={confirm.description}>
        <form action={formAction} className="flex flex-col gap-3">
          {result && !result.ok ? <ResultNotice result={result} /> : null}
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth autoFocus onClick={() => sheet.close()}>
              Cancelar
            </Button>
            <SubmitButton variant={variant} size="md" fullWidth>
              {confirm.confirmLabel}
            </SubmitButton>
          </div>
        </form>
      </Sheet>
    </div>
  )
}
