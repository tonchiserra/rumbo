/**
 * Classes of every text-like control (<input>, <textarea>, <select>). The invalid state comes from
 * aria-invalid, which Field sets together with the error message.
 */
export const CONTROL_CLASS =
  'min-h-12 w-full rounded-2xl border border-line bg-surface px-4 py-2.5 text-base text-foreground ' +
  'placeholder:text-muted focus-visible:border-accent disabled:cursor-not-allowed disabled:bg-background disabled:text-muted ' +
  'aria-[invalid=true]:border-red-700 dark:aria-[invalid=true]:border-red-400'

/** A <select> needs room for its arrow. */
export const SELECT_CLASS = `${CONTROL_CLASS} pr-10`

/** Label above a control. */
export const LABEL_CLASS = 'text-sm font-semibold text-muted'

/** Help text below a control. */
export const HINT_CLASS = 'text-sm text-muted'

/** Error below a control. Enters with a short rise (motion-safe) so the change is noticed. */
export const ERROR_CLASS = 'text-sm font-medium text-red-700 motion-safe:animate-rise dark:text-red-400'
