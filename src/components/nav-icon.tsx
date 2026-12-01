import { ViewTransition } from 'react'
import { Icon, type IconName } from '@/components/icon'

export type NavIconName = Extract<IconName, 'house' | 'calendar' | 'users' | 'car' | 'bus' | 'banknote' | 'clock' | 'user' | 'settings' | 'bell'>

/**
 * Icon of a bottom navigation link: line style, and fill style with an orange glow on the current page.
 * The fill pops in (`@starting-style` fires when it stops being `display: none`). Decorative: the link
 * text names the section.
 */
export function NavIcon({ name }: { name: NavIconName }) {
  return (
    <>
      <Icon name={name} className="size-6 group-aria-[current=page]:hidden" />
      <Icon
        name={name}
        filled
        className="hidden size-6 text-brand drop-shadow-[0_4px_8px_rgb(250_74_12_/_0.45)] transition-[scale,opacity] duration-300 ease-pop group-aria-[current=page]:block starting:opacity-0 motion-safe:starting:scale-75"
      />
    </>
  )
}

/**
 * Bar above the active tab. Render it only inside the active link: there is one per page, and on a
 * navigation it slides from the old tab to the new one (a shared view transition, see globals.css).
 * Phones and tablets only; the desktop sidebar marks the page with a background.
 */
export function NavIndicator() {
  return (
    <ViewTransition name="nav-indicator" share="nav-indicator" default="none">
      <span aria-hidden="true" className="absolute top-0 left-1/2 h-1 w-7 -translate-x-1/2 rounded-b-full bg-brand lg:hidden" />
    </ViewTransition>
  )
}

/**
 * Floating bar on phones and tablets: white, rounded, above the safe area.
 * On desktop (lg) it is a sticky sidebar in the first column of AppShell.
 * `app-nav` keeps it still, above the page, while the page underneath animates.
 */
export const NAV_CLASS =
  'fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-10 mx-auto max-w-md rounded-3xl bg-surface shadow-card [view-transition-name:app-nav] lg:sticky lg:inset-x-auto lg:top-6 lg:bottom-auto lg:col-start-1 lg:row-start-2 lg:mx-0 lg:mt-4 lg:w-full lg:max-w-none lg:self-start'

/**
 * The list of links. On the bar, each item is as wide as its label plus an equal share of the spare
 * room (`NAV_ITEM_CLASS`), so the gaps between labels are the same even when one label is much longer
 * ("Conductores"); equal columns would center the icons but leave uneven gaps between the words.
 * `px-3` makes the outer gaps match the inner ones. In the sidebar, one link per row.
 */
export const NAV_LIST_CLASS = 'flex px-3 lg:flex-col lg:gap-1 lg:p-2'

/** Each item of the list: grows from its content on the bar (never under the 44 px target), full width in the sidebar. */
export const NAV_ITEM_CLASS = 'min-w-11 flex-auto lg:flex-none'

/**
 * One link. The page link gets the accent ink and the filled icon; in the sidebar, also a soft background.
 * Press feedback: it settles quickly and springs back a little slower (asymmetric, transform only).
 */
export const NAV_LINK_CLASS =
  'group relative flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-medium whitespace-nowrap text-muted transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-[0.94] aria-[current=page]:font-semibold aria-[current=page]:text-accent-ink lg:h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-4 lg:text-[0.9375rem] lg:hover:bg-background lg:hover:text-foreground lg:motion-safe:active:scale-[0.98] lg:aria-[current=page]:bg-accent-soft lg:aria-[current=page]:text-accent-ink'
