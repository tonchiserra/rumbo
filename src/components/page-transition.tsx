import { ViewTransition } from 'react'

/** Types for <Link transitionTypes>. Only for hierarchical navigation: list → detail (forward) and back. */
export const NAV_FORWARD = ['nav-forward']
export const NAV_BACK = ['nav-back']

/**
 * Directional slide between pages (spec 10.2). It goes in each page.tsx, never in a layout:
 * layouts persist across navigations and enter/exit do not fire there.
 * Without a type (lateral navigation between sections) it does not animate: default="none".
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
      exit={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
      default="none"
    >
      <div>{children}</div>
    </ViewTransition>
  )
}
