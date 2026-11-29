/**
 * Loading block. Give it the same size as the content it replaces (avoids layout shifts).
 * `data-skeleton` lets tests wait until every streamed section has arrived.
 */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" data-skeleton="" className={`animate-pulse rounded-xl bg-black/5 ${className}`} />
}
