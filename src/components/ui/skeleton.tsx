import { cn } from './cn'

/**
 * Loading block. Give it the size of the content it replaces (avoids layout shifts).
 * `data-skeleton` lets tests wait until every streamed section has arrived.
 * It pulses only with motion allowed (an opacity animation); otherwise it is a still block.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" data-skeleton="" className={cn('rounded-3xl bg-line/70 motion-safe:animate-pulse', className)} />
}
