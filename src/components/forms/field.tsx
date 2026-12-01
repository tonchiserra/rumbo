'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'
import { Icon } from '@/components/icon'
import { CONTROL_CLASS, ERROR_CLASS, HINT_CLASS, LABEL_CLASS, SELECT_CLASS, TEXTAREA_CLASS } from '@/components/ui/control'

type FieldProps = { label: string; name: string; error?: string; hint?: string }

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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className={HINT_CLASS}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className={ERROR_CLASS}>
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
        className={className ?? TEXTAREA_CLASS}
      />
    </Frame>
  )
}

/** The same as Field, for a <select>. Pass the <option>s as children. */
export function SelectField({
  label,
  error,
  hint,
  id,
  className,
  children,
  'aria-describedby': extra,
  ...select
}: ComponentProps<'select'> & FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <Frame id={fieldId} label={label} hint={hint} error={error}>
      <span className="relative flex">
        <select
          {...select}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error, extra)}
          className={className ?? `${SELECT_CLASS} appearance-none`}
        >
          {children}
        </select>
        <Icon
          name="chevronRight"
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 rotate-90 text-muted"
        />
      </span>
    </Frame>
  )
}
