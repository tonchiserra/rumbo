import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { cn } from './cn'

/** Nothing to show yet: an icon, what is missing, what to do next and an optional action. */
export function EmptyState({
  title,
  icon,
  action,
  className,
  children,
}: {
  title: string
  icon?: IconName
  action?: ReactNode
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-3xl bg-surface px-5 py-8 text-center shadow-row', className)}>
      {icon ? (
        <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-background text-muted">
          <Icon name={icon} className="size-8" />
        </span>
      ) : null}
      <p className="font-display text-lg font-semibold">{title}</p>
      {children ? <div className="max-w-xs text-sm text-muted">{children}</div> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  )
}
