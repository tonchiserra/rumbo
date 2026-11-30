'use client'

import { startTransition, useCallback, useId, useOptimistic, useState } from 'react'
import { flushSync } from 'react-dom'
import { assignDutyShift, copyPreviousMonthShifts } from '@/app/admin/guardias/actions'
import {
  dayLabel,
  nextSlot,
  previousSlot,
  shiftCounts,
  shiftsText,
  slotOf,
  unfilledSlots,
  withAssignment,
  type DutyGridDay,
  type DutySlot,
} from '@/lib/domain/duty-grid'
import { periodLabel } from '@/lib/domain/duty-shifts'
import { capitalize } from '@/lib/domain/format'
import { Icon } from '@/components/icon'
import { Badge } from '@/components/ui/badge'
import type { Shift, ShiftPeriod } from '@/lib/domain/shifts'
import { ActionButton } from './action-button'
import { dialogStyles, useDialog, useDialogBehavior } from '@/components/ui/dialog'
import { buttonClass } from './styles'

type PickableDriver = { id: string; name: string }

type Props = {
  month: string
  days: DutyGridDay[]
  /** Active drivers: the only ones that can be assigned. */
  drivers: PickableDriver[]
  hours: Record<ShiftPeriod, string>
  previousMonthName: string
  /** Empty slots that "Copiar mes anterior" would fill now. */
  copyCount: number
}

/** "martes 1 de diciembre, día": a slot in the middle of a sentence. */
function slotName(shift: Shift): string {
  return `${dayLabel(shift.date).toLocaleLowerCase('es-AR')}, ${periodLabel(shift.period).toLowerCase()}`
}

function unfilledText(count: number): string {
  if (count === 0) return 'Están todos los turnos cargados.'
  return count === 1 ? 'Falta 1 turno por cargar.' : `Faltan ${count} turnos por cargar.`
}

function emptyShiftsText(count: number): string {
  return `${shiftsText(count)} ${count === 1 ? 'vacío' : 'vacíos'}`
}

/**
 * Monthly duty grid (spec 6), mobile first (decision 5): one row per day with two buttons; each opens a
 * bottom sheet with the active drivers. Picking saves optimistically and moves on to the next shift.
 * Next dispatches Server Actions one at a time, so fast picks queue up instead of racing.
 */
export function DutyGrid({ month, days, drivers, hours, previousMonthName, copyCount }: Props) {
  const [view, applyAssignment] = useOptimistic(days, withAssignment)
  const [editing, setEditing] = useState<Shift | null>(null)
  const [advance, setAdvance] = useState(true)
  const [problem, setProblem] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const sheet = useDialog()
  const { ref: sheetRef } = sheet
  const titleId = useId()
  // The content stays until the exit animation ends, so the sheet does not go blank while it slides out.
  const clearAfterExit = useCallback(() => {
    const dialog = sheet.ref.current
    if (!dialog) return
    void Promise.allSettled(dialog.getAnimations({ subtree: true }).map((animation) => animation.finished)).then(() => {
      if (!dialog.open) setEditing(null)
    })
  }, [sheet.ref])
  const sheetBehavior = useDialogBehavior(sheet, { onClose: clearAfterExit })

  const unfilled = unfilledSlots(view)
  const counts = shiftCounts(view)
  const day = editing ? (view.find((candidate) => candidate.date === editing.date) ?? null) : null
  const slot = editing ? slotOf(view, editing) : null
  const previous = editing ? previousSlot(editing, month) : null
  const following = editing ? nextSlot(editing, month) : null

  function open(shift: Shift) {
    // The sheet's content (and the heading that names it) must exist before showModal() moves the focus in.
    flushSync(() => {
      setEditing({ date: shift.date, period: shift.period })
      setProblem(null)
      setAnnouncement('')
    })
    sheet.open()
  }

  function pick(driver: PickableDriver | null) {
    if (!editing) return
    const target = editing
    const where = slotName(target)
    const next = advance ? nextSlot(target, month) : null
    const done = driver ? `${driver.name} quedó de guardia el ${where}.` : `Quedó sin guardia el ${where}.`
    setProblem(null)
    setAnnouncement(next ? `${done} Sigue: ${slotName(next)}.` : done)
    startTransition(async () => {
      applyAssignment({ ...target, driverId: driver?.id ?? null, driverName: driver?.name ?? null })
      const result = await assignDutyShift({ ...target, driverId: driver?.id ?? null })
      // The optimistic slot goes back by itself when the transition ends; say which one failed.
      if (!result.ok) {
        setAnnouncement('')
        setProblem(`No se guardó el ${where}: ${result.error.message}`)
      }
    })
    if (next) setEditing(next)
    else sheet.close()
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm">{unfilledText(unfilled)}</p>
        <ActionButton
          run={() => copyPreviousMonthShifts(month)}
          label="Copiar mes anterior"
          disabled={copyCount === 0}
          confirm={{
            title: `¿Copiar las guardias de ${previousMonthName}?`,
            description: `Vamos a completar ${emptyShiftsText(copyCount)} con las guardias de ${previousMonthName}, respetando el día de la semana. Lo que ya cargaste no se toca.`,
            confirmLabel: 'Copiar',
          }}
          successText={({ copied }) =>
            copied === 0 ? 'No quedaban turnos vacíos para copiar.' : `Copiamos ${shiftsText(copied)}.`
          }
        />
      </div>
      {copyCount === 0 && unfilled > 0 ? (
        <p className="text-sm text-muted">No hay guardias de {previousMonthName} para copiar en los turnos vacíos.</p>
      ) : null}
      {problem && !editing ? (
        <p role="alert" className="text-sm font-medium">
          {problem}
        </p>
      ) : null}

      <ol className="flex flex-col divide-y divide-line rounded-3xl bg-surface shadow-card">
        {view.map((gridDay) => (
          <li
            key={gridDay.date}
            id={`dia-${gridDay.date}`}
            data-weekend={gridDay.weekend}
            className="flex scroll-mt-4 gap-3 px-3 py-2 data-[weekend=true]:bg-background"
          >
            <p aria-hidden="true" className="w-10 shrink-0 text-sm">
              <span className="block capitalize text-muted">{gridDay.weekday}</span>
              <span className="text-xl font-semibold">{gridDay.dayOfMonth}</span>
            </p>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 @2xl:grid @2xl:grid-cols-2 @2xl:gap-3">
              <SlotButton slot={gridDay.slots.day} dateLabel={gridDay.label} onOpen={open} />
              <SlotButton slot={gridDay.slots.night} dateLabel={gridDay.label} onOpen={open} />
            </div>
          </li>
        ))}
      </ol>

      <dialog ref={sheetRef} data-variant="sheet" aria-labelledby={titleId} {...sheetBehavior} className={dialogStyles('sheet')}>
        {slot && day ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 id={titleId} className="text-xl font-semibold">
                  {day.label} · {periodLabel(slot.period)}
                </h2>
                <p className="text-sm text-muted">{capitalize(hours[slot.period])}</p>
              </div>
              <button type="button" onClick={() => sheet.close()} className={buttonClass('neutral')}>
                Cerrar
              </button>
            </div>
            <div className="flex justify-between gap-2">
              <button
                type="button"
                disabled={!previous}
                onClick={() => {
                  if (previous) setEditing(previous)
                }}
                className={buttonClass('neutral')}
              >
                <Icon name="arrowLeft" className="size-4" /> Turno anterior
              </button>
              <button
                type="button"
                disabled={!following}
                onClick={() => {
                  if (following) setEditing(following)
                }}
                className={buttonClass('neutral')}
              >
                Turno siguiente <Icon name="arrowRight" className="size-4" />
              </button>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={advance}
                onChange={(event) => setAdvance(event.target.checked)}
                className="size-5 accent-accent"
              />
              Pasar al turno siguiente al elegir
            </label>
            {problem ? (
              <p role="alert" className="text-sm font-medium">
                {problem}
              </p>
            ) : null}
            {drivers.length === 0 ? (
              <p className="text-sm">No hay conductores activos para asignar.</p>
            ) : (
              <ul aria-label="Conductores activos" className="flex flex-col gap-2">
                {drivers.map((driver) => (
                  <li key={driver.id}>
                    <button
                      type="button"
                      aria-pressed={slot.driverId === driver.id}
                      onClick={() => pick(driver)}
                      className="flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl bg-surface px-3 text-left shadow-row transition-[scale] duration-150 ease-snappy motion-safe:active:scale-[0.98] aria-pressed:bg-accent-soft aria-pressed:font-semibold aria-pressed:ring-2 aria-pressed:ring-accent"
                    >
                      <span>{driver.name}</span>{' '}
                      <span className="shrink-0 text-sm font-normal text-muted">
                        {shiftsText(counts.get(driver.id) ?? 0)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              disabled={slot.driverId === null}
              onClick={() => pick(null)}
              className={buttonClass('danger')}
            >
              Quitar guardia
            </button>
          </div>
        ) : null}
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </dialog>
    </div>
  )
}

function slotState(slot: DutySlot): 'pending' | 'attention' | 'empty' | 'assigned' {
  if (slot.pending) return 'pending'
  if (slot.needsAttention) return 'attention'
  return slot.driverId === null ? 'empty' : 'assigned'
}

/** One period of one day. Its name starts with the date for screen readers: "Martes 1 de diciembre, Día Ana Pérez". */
function SlotButton({ slot, dateLabel, onOpen }: { slot: DutySlot; dateLabel: string; onOpen: (shift: Shift) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(slot)}
      aria-current={slot.isCurrent ? 'true' : undefined}
      data-state={slotState(slot)}
      className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-line bg-surface px-3 text-left text-sm data-[state=attention]:border-2 data-[state=attention]:border-foreground data-[state=empty]:border-dashed data-[state=empty]:text-muted data-[state=pending]:motion-safe:animate-pulse transition-[scale] duration-150 ease-snappy motion-safe:active:scale-[0.98] aria-[current=true]:border-accent aria-[current=true]:bg-accent-soft"
    >
      <span className="sr-only">{dateLabel}, </span>
      <span className="w-12 shrink-0 text-xs font-medium text-muted">{periodLabel(slot.period)}</span>{' '}
      <span className="min-w-0 flex-1 truncate">{slot.driverName ?? 'Sin asignar'}</span>
      {slot.needsAttention ? (
        <>
          {' '}
          <span className="shrink-0 text-xs font-semibold">Reasignar</span>
        </>
      ) : null}
      {slot.isCurrent ? (
        <>
          {' '}
          <Badge tone="accent" size="xs" className="shrink-0">Ahora</Badge>
        </>
      ) : null}
    </button>
  )
}
