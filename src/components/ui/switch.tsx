'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from './cn'

/**
 * On/off control: a real checkbox with role="switch", so it submits in forms, works with the
 * keyboard (Space) and is announced as a switch. The thumb slides (globals.css, .ui-switch).
 * Pass `checked` + `onChange` (controlled) or `defaultChecked` (inside a form).
 */
export function Switch({
  label,
  description,
  className,
  id,
  ...input
}: { label: ReactNode; description?: ReactNode } & Omit<ComponentProps<'input'>, 'type' | 'role'>) {
  const generated = useId()
  const inputId = id ?? generated
  const descriptionId = description ? `${inputId}-description` : undefined
  return (
    <div className={cn('flex min-h-11 items-center justify-between gap-4', className)}>
      <span className="flex flex-col gap-0.5">
        <label htmlFor={inputId} className="font-semibold">
          {label}
        </label>
        {description ? (
          <span id={descriptionId} className="text-sm text-muted">
            {description}
          </span>
        ) : null}
      </span>
      <input {...input} id={inputId} type="checkbox" role="switch" aria-describedby={descriptionId} className="ui-switch" />
    </div>
  )
}
