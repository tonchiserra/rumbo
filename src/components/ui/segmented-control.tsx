'use client'

import { useId, type CSSProperties, type ReactNode } from 'react'
import { cn } from './cn'

/**
 * Two to four exclusive views of the same thing ("Día / Noche"). Native radios, so arrow keys work
 * and the group submits in a form. The white pill slides between options with anchor positioning
 * (globals.css, .ui-segmented); without support, the checked option is drawn static.
 * For options that change the URL use ChipLink in a <nav> instead: the pill cannot follow a navigation.
 */
export function SegmentedControl<V extends string>({
  label,
  name,
  options,
  value,
  onChange,
  className,
}: {
  /** Accessible name of the group (visually hidden). */
  label: string
  name: string
  options: { value: V; label: ReactNode }[]
  value: V
  onChange: (value: V) => void
  className?: string
}) {
  const id = useId()
  // anchor-name must be a dashed ident: one per instance, without the characters useId adds.
  const anchor = { '--segment-anchor': `--segment-${id.replace(/[^a-zA-Z0-9_-]/g, '')}` } as CSSProperties
  return (
    <fieldset className={cn('m-0 min-w-0 border-0 p-0', className)}>
      <legend className="sr-only">{label}</legend>
      <div style={anchor} className="ui-segmented flex rounded-full bg-line/70 p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="relative z-10 flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium text-muted has-checked:font-semibold has-checked:text-foreground has-focus-visible:outline-3 has-focus-visible:outline-brand"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
