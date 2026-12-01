import { cn } from '@/components/ui/cn'

/**
 * Where a ride request picks up and where it goes, the way ride apps draw it: a dot, a line and a
 * square. The marks are decorative; "Desde" and "Hasta" say it in words.
 */
export function RideRequestRoute({ origin, destination, className }: { origin: string; destination: string; className?: string }) {
  return (
    <div className={cn('flex flex-col', className)}>
      <div className="flex gap-3">
        <span aria-hidden="true" className="flex w-3 shrink-0 flex-col items-center pt-1.5">
          <span className="size-2.5 rounded-full bg-foreground" />
          <span className="mt-1 w-0.5 flex-1 rounded-full bg-line" />
        </span>
        <p className="flex min-w-0 flex-col pb-3">
          <span className="text-xs font-semibold text-muted">Desde</span>
          <span className="font-semibold break-words">{origin}</span>
        </p>
      </div>
      <div className="flex gap-3">
        <span aria-hidden="true" className="flex w-3 shrink-0 justify-center pt-1.5">
          <span className="size-2.5 rounded-[3px] bg-brand" />
        </span>
        <p className="flex min-w-0 flex-col">
          <span className="text-xs font-semibold text-muted">Hasta</span>
          <span className="font-semibold break-words">{destination}</span>
        </p>
      </div>
    </div>
  )
}
