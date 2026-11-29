'use client'

import type { ComponentProps } from 'react'
import { useFormStatus } from 'react-dom'

const BUTTON_CLASS =
  'flex h-11 items-center justify-center rounded-lg bg-accent px-4 font-medium text-white disabled:opacity-60'

/**
 * Always type="submit". Disabled while the form is pending or when `disabled` is passed, and shows
 * `pendingLabel` meanwhile. Inside a `<form action>` it reads useFormStatus; forms that submit from
 * onSubmit (useFormAction) pass `pending` themselves. A passed className replaces the default one.
 */
export function SubmitButton({
  children,
  pendingLabel = 'Guardando…',
  pending,
  disabled,
  className,
  ...props
}: ComponentProps<'button'> & { pendingLabel?: string; pending?: boolean }) {
  const status = useFormStatus()
  const busy = pending ?? status.pending
  return (
    <button {...props} type="submit" disabled={busy || disabled} className={className ?? BUTTON_CLASS}>
      {busy ? pendingLabel : children}
    </button>
  )
}
