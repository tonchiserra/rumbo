import type { ReactNode } from 'react'
import { cn } from './cn'

/**
 * A titled section of a page: <section aria-labelledby> with an h2 and an optional action on the
 * right ("Ver todos"). `id` is required so the heading can name the region.
 */
export function Section({
  id,
  title,
  action,
  className,
  children,
}: {
  id: string
  title: ReactNode
  action?: ReactNode
  className?: string
  children: ReactNode
}) {
  const titleId = `${id}-title`
  return (
    <section id={id} aria-labelledby={titleId} className={cn('flex scroll-mt-4 flex-col gap-3', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={titleId} className="text-xl font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Page title block: the h1 and an optional lead paragraph. */
export function PageHeader({ title, lead, className }: { title: ReactNode; lead?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
      {lead ? <p className="max-w-prose text-muted">{lead}</p> : null}
    </div>
  )
}
