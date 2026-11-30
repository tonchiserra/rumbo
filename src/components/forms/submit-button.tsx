'use client'

import type { ComponentProps } from 'react'
import { useFormStatus } from 'react-dom'
import { Button } from '@/components/ui/button'

/**
 * Always type="submit". Busy (spinner, aria-busy, disabled) while the form is pending, and shows
 * `pendingLabel` meanwhile. Inside a `<form action>` it reads useFormStatus; forms that submit from
 * onSubmit (useFormAction) pass `pending` themselves. Looks like the primary Button unless told otherwise.
 */
export function SubmitButton({
  children,
  pendingLabel = 'Guardando…',
  pending,
  variant = 'primary',
  size = 'lg',
  ...props
}: Omit<ComponentProps<typeof Button>, 'type' | 'loading'> & { pendingLabel?: string; pending?: boolean }) {
  const status = useFormStatus()
  const busy = pending ?? status.pending
  return (
    <Button {...props} type="submit" variant={variant} size={size} loading={busy}>
      {busy ? pendingLabel : children}
    </Button>
  )
}
