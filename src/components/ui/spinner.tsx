import { cn } from './cn'

/**
 * Busy indicator. Decorative: the control that shows it says what is happening (aria-busy plus a
 * label such as "Guardando…"). With reduced motion it stays still as a partial ring.
 */
export function Spinner({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={cn('size-5 motion-safe:animate-spin', className)}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
