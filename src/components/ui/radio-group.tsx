'use client'

import { useId, type ReactNode } from 'react'
import { cn } from './cn'

export type RadioOption<V extends string> = { value: V; label: ReactNode; description?: ReactNode; disabled?: boolean }

/**
 * A short list of exclusive options as rows inside one card ("Disponible por: 1 hora / 3 horas…").
 * Native radios in a <fieldset> with a <legend>: arrow keys move between options.
 * Controlled (`value` + `onChange`) or uncontrolled inside a form (`defaultValue` + `name`).
 */
export function RadioGroup<V extends string>({
  legend,
  name,
  options,
  value,
  defaultValue,
  onChange,
  className,
}: {
  legend: ReactNode
  name: string
  options: RadioOption<V>[]
  value?: V
  defaultValue?: V
  onChange?: (value: V) => void
  className?: string
}) {
  const id = useId()
  return (
    <fieldset className={cn('m-0 flex flex-col gap-2 border-0 p-0', className)}>
      <legend className="mb-2 text-sm font-semibold text-muted">{legend}</legend>
      <div className="flex flex-col divide-y divide-line rounded-3xl bg-surface px-5 shadow-row">
        {options.map((option) => {
          const optionId = `${id}-${option.value}`
          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className="group flex min-h-14 cursor-pointer items-center gap-4 py-3 has-disabled:cursor-not-allowed has-disabled:opacity-50"
            >
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                disabled={option.disabled}
                {...(value === undefined
                  ? { defaultChecked: defaultValue === option.value }
                  : { checked: value === option.value, onChange: () => onChange?.(option.value) })}
                className="peer size-5 shrink-0 accent-accent motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:active:scale-90"
              />
              <span className="flex flex-col gap-0.5">
                <span className="peer-checked:font-semibold">{option.label}</span>
                {option.description ? <span className="text-sm text-muted">{option.description}</span> : null}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
