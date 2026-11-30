import { ViewTransition } from 'react'

/**
 * Types for <Link transitionTypes>. Hierarchical navigation: list → detail (forward) and back.
 * Lateral: between sections of the bottom bar (and links that jump to another section).
 */
export const NAV_FORWARD = ['nav-forward']
export const NAV_BACK = ['nav-back']
export const NAV_LATERAL = ['nav-lateral']

const PAGE_ANIMATIONS = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', 'nav-lateral': 'nav-fade', default: 'none' }

/**
 * Page change animation (spec 10.2): a directional slide for hierarchical links and a fade-through
 * between sections. It goes in each page.tsx, never in a layout: layouts persist across navigations
 * and enter/exit do not fire there. Without a type (browser back, refresh) it does not animate.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={PAGE_ANIMATIONS} exit={PAGE_ANIMATIONS} default="none">
      <div>{children}</div>
    </ViewTransition>
  )
}
