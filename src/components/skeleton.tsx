/** Loading block. Give it the same size as the content it replaces (avoids layout shifts). */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-black/5 ${className}`} />
}
