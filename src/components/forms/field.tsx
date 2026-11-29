'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'

type FieldProps = { label: string; name: string; error?: string; hint?: string }

const CONTROL_CLASS =
  'min-h-11 w-full rounded-lg border border-black/15 bg-background px-3 py-2 aria-[invalid=true]:border-red-700'

function describedBy(id: string, hint: string | undefined, error: string | undefined, extra: string | undefined) {
  return [extra, hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined
}

/** Label, control, hint and error. The ids of hint and error are the ones describedBy() links. */
function Frame({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm opacity-80">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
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
    <Frame id={fieldId} label={label} hint={hint} error={error}>
      <input
        {...input}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error, extra)}
        className={className ?? CONTROL_CLASS}
      />
    </Frame>
  )
}

/** The same as Field, for a <textarea> (driver bio, ride notes). */
export function TextAreaField({
  label,
  error,
  hint,
  id,
  className,
  'aria-describedby': extra,
  ...textarea
}: ComponentProps<'textarea'> & FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <Frame id={fieldId} label={label} hint={hint} error={error}>
      <textarea
        {...textarea}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error, extra)}
        className={className ?? CONTROL_CLASS}
      />
    </Frame>
  )
}
