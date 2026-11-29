import type { MouseEvent } from 'react'

export type Tone = 'primary' | 'neutral' | 'danger'

const BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-1 rounded-lg px-4 text-sm font-medium disabled:opacity-50'

const TONES: Record<Tone, string> = {
  primary: 'bg-accent text-white',
  neutral: 'border border-black/15 bg-background text-foreground',
  // PROVISIONAL: no "danger" color until /design. The thick outline and the weight set it apart.
  danger: 'border-2 border-foreground bg-background font-semibold text-foreground',
}

export function buttonClass(tone: Tone): string {
  return `${BUTTON} ${TONES[tone]}`
}

export const BADGE_CLASS =
  'rounded-full border border-black/15 px-2 py-0.5 text-xs data-[tone=positive]:border-accent data-[tone=positive]:text-accent data-[tone=warning]:border-foreground data-[tone=warning]:font-semibold'

/** Native <dialog>: a bottom sheet on phones, centered from `sm` up. `sheet` animates it (globals.css). */
export const SHEET_CLASS =
  'sheet m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-background p-0 pb-[env(safe-area-inset-bottom)] text-foreground backdrop:bg-black/40 sm:m-auto sm:max-w-md sm:rounded-2xl'

/** Esc already closes a modal <dialog>. A click on the backdrop lands on the dialog itself: close it too. */
export function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>): void {
  if (event.target === event.currentTarget) event.currentTarget.close()
}
