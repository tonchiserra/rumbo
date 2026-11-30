'use client'

import { useId, useState } from 'react'
import { cn } from './cn'

/**
 * A small whole number with − and + (seats). The value is submitted through a hidden input named
 * `name`, and the number is an <output> so screen readers announce each change. The new number
 * rises into place (it is re-keyed, so @starting-style runs again).
 */
export function Stepper({
  label,
  name,
  min = 0,
  max,
  defaultValue = min,
  value: controlled,
  onChange,
  className,
}: {
  label: string
  name?: string
  min?: number
  max: number
  defaultValue?: number
  value?: number
  onChange?: (value: number) => void
  className?: string
}) {
  const id = useId()
  const [internal, setInternal] = useState(defaultValue)
  const value = controlled ?? internal

  function set(next: number) {
    const clamped = Math.min(max, Math.max(min, next))
    if (controlled === undefined) setInternal(clamped)
    onChange?.(clamped)
  }

  const step =
    'flex size-11 items-center justify-center rounded-full text-xl font-semibold transition-[scale] duration-150 ease-snappy motion-safe:active:scale-90 disabled:pointer-events-none disabled:bg-line disabled:text-muted'

  return (
    <div role="group" aria-labelledby={`${id}-label`} className={cn('flex flex-col gap-2', className)}>
      <span id={`${id}-label`} className="text-sm font-semibold text-muted">
        {label}
      </span>
      <div className="inline-flex items-center gap-1 self-start rounded-full bg-background p-1">
        <button id={`${id}-minus`} type="button" aria-label={`Restar uno a ${label.toLowerCase()}`} onClick={() => set(value - 1)} disabled={value <= min} className={cn(step, 'bg-surface text-foreground shadow-row')}>
          −
        </button>
        <output aria-live="polite" htmlFor={`${id}-minus ${id}-plus`} className="flex min-w-12 justify-center font-display text-lg font-bold">
          <span
            key={value}
            className="inline-block transition-[opacity,translate] duration-150 ease-snappy starting:opacity-0 motion-safe:starting:translate-y-1"
          >
            {value}
          </span>
        </output>
        <button id={`${id}-plus`} type="button" aria-label={`Sumar uno a ${label.toLowerCase()}`} onClick={() => set(value + 1)} disabled={value >= max} className={cn(step, 'bg-accent text-white')}>
          +
        </button>
      </div>
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </div>
  )
}
