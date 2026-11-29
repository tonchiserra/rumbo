'use client'

import { useActionState, useId, useRef } from 'react'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import type { ActionResult } from '@/lib/actions/result'
import { buttonClass, closeOnBackdrop, SHEET_CLASS, type Tone } from './styles'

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
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [result, formAction] = useActionState<ActionResult<T> | null>(async () => {
    const outcome = await run()
    if (outcome.ok) dialogRef.current?.close()
    return outcome
  }, null)

  const content = (
    <>
      {label}
      {labelSuffix ? <span className="sr-only"> {labelSuffix}</span> : null}
    </>
  )
  const success = result?.ok && successText ? successText(result.data) : undefined

  if (!confirm) {
    return (
      <form action={formAction} className="flex flex-col gap-1">
        <SubmitButton className={buttonClass(tone)} disabled={disabled}>
          {content}
        </SubmitButton>
        <ResultNotice result={result} success={success} />
      </form>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={disabled}
        onClick={() => dialogRef.current?.showModal()}
        className={buttonClass(tone)}
      >
        {content}
      </button>
      {result?.ok ? <ResultNotice result={result} success={success} /> : null}
      <dialog ref={dialogRef} aria-labelledby={titleId} onClick={closeOnBackdrop} className={SHEET_CLASS}>
        <form action={formAction} className="flex flex-col gap-3 p-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {confirm.title}
          </h2>
          <p>{confirm.description}</p>
          {result && !result.ok ? <ResultNotice result={result} /> : null}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={`${buttonClass('neutral')} flex-1`}
            >
              Cancelar
            </button>
            <SubmitButton className={`${buttonClass(tone)} flex-1`}>{confirm.confirmLabel}</SubmitButton>
          </div>
        </form>
      </dialog>
    </div>
  )
}
