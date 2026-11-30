import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { cn } from './cn'

export type NoticeTone = 'success' | 'error' | 'warning' | 'info'

const TONES: Record<NoticeTone, { box: string; icon: IconName }> = {
  success: { box: 'bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-200', icon: 'circleCheck' },
  error: { box: 'bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-200', icon: 'circleWarning' },
  warning: { box: 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200', icon: 'circleWarning' },
  info: { box: 'bg-accent-soft/60 text-foreground', icon: 'circleInfo' },
}

/**
 * Inline message. Errors are an alert (read at once); the rest a polite status. It rises into place
 * when it appears (motion-safe), so a new result after a submit is noticed.
 * For static, always-present guidance pass `live={false}`: it then has no role.
 */
export function Notice({
  tone = 'info',
  title,
  live = true,
  className,
  children,
}: {
  tone?: NoticeTone
  title?: ReactNode
  live?: boolean
  className?: string
  children?: ReactNode
}) {
  const { box, icon } = TONES[tone]
  const role = live ? (tone === 'error' ? 'alert' : 'status') : undefined
  return (
    <div role={role} className={cn('flex gap-3 rounded-2xl px-4 py-3 text-sm motion-safe:animate-rise', box, className)}>
      <Icon name={icon} className="mt-px size-5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(!title && 'font-medium')}>{children}</div> : null}
      </div>
    </div>
  )
}
