'use client'

import { Icon } from '@/components/icon'
import { Button, ButtonLink } from './button'

/**
 * Body of an error.tsx boundary. Never shows the raw error (spec 11): a message, a retry and,
 * optionally, a way out. It rises into place so the switch from content to error is noticed.
 */
export function ErrorState({
  message,
  onRetry,
  exit,
}: {
  message: string
  onRetry: () => void
  exit?: { href: string; label: string }
}) {
  return (
    <section role="alert" className="flex flex-col items-center gap-4 py-10 text-center motion-safe:animate-rise">
      <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
        <Icon name="circleWarning" className="size-8" />
      </span>
      <h1 className="text-2xl font-bold tracking-tight">Algo salió mal</h1>
      <p className="max-w-xs text-muted">{message}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => onRetry()}>Reintentar</Button>
        {exit ? (
          <ButtonLink href={exit.href} variant="ghost">
            {exit.label}
          </ButtonLink>
        ) : null}
      </div>
    </section>
  )
}
