'use client'

import { useId, type ComponentProps } from 'react'

type FieldProps = { label: string; name: string; error?: string; hint?: string }

const CONTROL_CLASS =
  'min-h-11 w-full rounded-lg border border-black/15 bg-background px-3 py-2 aria-[invalid=true]:border-red-700'

function describedBy(id: string, hint: string | undefined, error: string | undefined, extra: string | undefined) {
  return [extra, hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined
}

/**
 * Label, input, hint and error, linked for screen readers (aria-describedby, aria-invalid).
 * Every other prop goes to the <input>; a passed className replaces the default one.
 */
export function Field({
  label,
  error,
  hint,
  id,
  className,
  'aria-describedby': extra,
  ...input
}: ComponentProps<'input'> & FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={fieldId} className="text-sm font-medium">
        {label}
      </label>
      <input
        {...input}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error, extra)}
        className={className ?? CONTROL_CLASS}
      />
      {hint ? (
        <p id={`${fieldId}-hint`} className="text-sm opacity-80">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId}-error`} className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}
