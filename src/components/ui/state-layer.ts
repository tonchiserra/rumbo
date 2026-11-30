/**
 * Hover and press tint of a control, faded with opacity only (spec 10.3), so colors never snap.
 * A `::before` between the control's background and its content; the control sets the tint color
 * with `before:bg-*` (darker on light fills, lighter on dark ones). It fades out slowly and in fast.
 */
export const STATE_LAYER =
  'relative isolate before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] ' +
  'before:opacity-0 before:transition-opacity before:duration-200 before:ease-snappy ' +
  'hover:before:opacity-[0.08] active:before:opacity-[0.14] active:before:duration-75'
