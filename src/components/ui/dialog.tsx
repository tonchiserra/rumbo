'use client'

import { useCallback, useEffect, useId, useRef, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { IconButton } from './icon-button'
import { cn } from './cn'

/*
 * Native modal <dialog> (spec 10.1): the browser makes the page inert, keeps focus inside, closes on
 * Esc or the back gesture and gives focus back to the opener. Animations live in globals.css (.ui-dialog).
 */

let displayTransitionSupport: boolean | undefined

/** Whether a `display: none` transition really runs (Firefox parses allow-discrete but does not run it). */
function canTransitionDisplay(): boolean {
  if (displayTransitionSupport !== undefined) return displayTransitionSupport
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) return false
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  void getComputedStyle(probe).display
  probe.style.display = 'none'
  displayTransitionSupport = getComputedStyle(probe).display === 'block'
  probe.remove()
  return displayTransitionSupport
}

/** Can the dialog stay in the top layer while it animates out? */
function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay()
}

/** Closes with the exit animation in every browser: where it cannot run natively, [data-closing] runs it first. */
export async function closeAnimated(dialog: HTMLDialogElement, returnValue?: string) {
  if (!dialog.open) return
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '')
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ])
    }
    // Reopened meanwhile: keep it open.
    if (!dialog.hasAttribute('data-closing')) return
    dialog.removeAttribute('data-closing')
  }
  dialog.close(returnValue)
}

export type DialogControls = {
  ref: RefObject<HTMLDialogElement | null>
  open: () => void
  close: (returnValue?: string) => void
}

/** Opens and closes a <Dialog> or <Sheet> from code: `const dialog = useDialog()` → `<Dialog controls={dialog}>`. */
export function useDialog(): DialogControls {
  const ref = useRef<HTMLDialogElement>(null)
  const open = useCallback(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.removeAttribute('data-closing')
    if (!dialog.open) dialog.showModal()
  }, [])
  const close = useCallback((returnValue?: string) => {
    if (ref.current) void closeAnimated(ref.current, returnValue)
  }, [])
  return { ref, open, close }
}

export type DialogVariant = 'center' | 'sheet'

const VARIANT_CLASS: Record<DialogVariant, string> = {
  center: 'm-auto w-[calc(100%-2rem)] max-w-sm rounded-[2rem] p-5',
  // A bottom sheet on phones; from `sm` up, a centered dialog.
  sheet:
    'm-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-[2rem] px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:m-auto sm:max-w-md sm:rounded-[2rem] sm:p-5',
}

/**
 * Classes for a custom <dialog> body that still animates like Dialog/Sheet. Also set
 * `data-variant={variant}` on the element and spread `useDialogBehavior()`.
 */
export function dialogStyles(variant: DialogVariant, className?: string): string {
  return cn('ui-dialog bg-surface text-foreground shadow-card', VARIANT_CLASS[variant], className)
}

/**
 * Esc, the back gesture and (if `dismissible`) a tap outside all close with the exit animation.
 * Returns the pointer handlers to spread on the <dialog>.
 */
export function useDialogBehavior(
  { ref, close }: DialogControls,
  { dismissible = true, onClose }: { dismissible?: boolean; onClose?: () => void } = {},
) {
  const pressedOutside = useRef(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    function onCancel(event: Event) {
      event.preventDefault()
      close()
    }
    function onNativeClose() {
      onClose?.()
    }
    dialog.addEventListener('cancel', onCancel)
    dialog.addEventListener('close', onNativeClose)
    return () => {
      dialog.removeEventListener('cancel', onCancel)
      dialog.removeEventListener('close', onNativeClose)
    }
  }, [ref, close, onClose])

  // Light dismiss: press AND release outside the box (a text selection that ends outside does not close it).
  function isOutside(event: PointerEvent<HTMLDialogElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
  }

  if (!dismissible) return {}
  return {
    onPointerDown: (event: PointerEvent<HTMLDialogElement>) => {
      pressedOutside.current = isOutside(event)
    },
    onPointerUp: (event: PointerEvent<HTMLDialogElement>) => {
      if (pressedOutside.current && isOutside(event)) close()
    },
  }
}

type DialogProps = {
  controls: DialogControls
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  /** Buttons at the bottom. A Cancel button: `<Button onClick={() => controls.close()}>`. */
  footer?: ReactNode
  /** A tap on the backdrop also closes it (false for unsaved forms). */
  dismissible?: boolean
  onClose?: () => void
  className?: string
}

function DialogFrame({ variant, controls, title, description, children, footer, dismissible = true, onClose, className }: DialogProps & { variant: DialogVariant }) {
  const titleId = useId()
  const descriptionId = useId()
  const behavior = useDialogBehavior(controls, { dismissible, onClose })
  const { ref, close } = controls

  return (
    <dialog
      ref={ref}
      data-variant={variant}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      {...behavior}
      className={dialogStyles(variant, className)}
    >
      {variant === 'sheet' ? <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line sm:hidden" /> : null}
      <h1 id={titleId} className="pr-12 font-display text-2xl font-bold tracking-tight">
        {title}
      </h1>
      {description ? (
        <p id={descriptionId} className="mt-2 text-muted">
          {description}
        </p>
      ) : null}
      {children ? <div className="mt-5">{children}</div> : null}
      {footer ? <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div> : null}
      {/*
        Last in the DOM so the initial focus lands on the content (or its autoFocus), drawn top right.
        The wrapper does the positioning: the button's state layer makes it `relative`, which would
        override an `absolute` class on the button itself.
      */}
      <div className={cn('absolute right-3', variant === 'sheet' ? 'top-7 sm:top-4' : 'top-4')}>
        <IconButton icon="close" label="Cerrar" variant="ghost" onClick={() => close()} />
      </div>
    </dialog>
  )
}

/** Centered modal: confirmations, short questions. Put `autoFocus` on the safe action. */
export function Dialog(props: DialogProps) {
  return <DialogFrame variant="center" {...props} />
}

/** Bottom sheet on phones (centered from `sm` up): forms and pickers. */
export function Sheet(props: DialogProps) {
  return <DialogFrame variant="sheet" {...props} />
}
