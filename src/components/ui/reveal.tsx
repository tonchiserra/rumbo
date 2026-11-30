import type { ComponentProps, ElementType, ReactNode } from 'react'
import { cn } from './cn'

/**
 * Content that rises into place as it scrolls into view (spec 10.2, scroll layer): CSS
 * `animation-timeline: view()`, no JavaScript. Without support or with reduced motion it is simply
 * there. Use it below the fold only; content visible on load must not animate in.
 */
export function Reveal<T extends ElementType = 'div'>({
  as,
  className,
  children,
  ...props
}: { as?: T; className?: string; children: ReactNode } & Omit<ComponentProps<T>, 'as' | 'className' | 'children'>) {
  const Element: ElementType = as ?? 'div'
  return (
    <Element {...props} className={cn('ui-reveal', className)}>
      {children}
    </Element>
  )
}
