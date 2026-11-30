'use client'

import { Icon } from '@/components/icon'
import { TownPicker } from '@/components/town-picker'
import { cn } from '@/components/ui/cn'
import { Sheet, useDialog } from '@/components/ui/dialog'
import { STATE_LAYER } from '@/components/ui/state-layer'
import { APP_NAME } from '@/lib/config/app'
import type { TownOption } from '@/lib/data/types'

/**
 * The location button at the top of the home page ("Totoras, Santa Fe ⌄"), like the pickup point of
 * a ride app: it opens a sheet with the towns. Picking another one goes to its home page.
 */
export function TownSwitcher({ towns, current }: { towns: readonly TownOption[]; current: TownOption }) {
  const dialog = useDialog()
  return (
    <>
      <button
        type="button"
        onClick={dialog.open}
        aria-haspopup="dialog"
        aria-label={`Estás en ${current.name}. Cambiar de localidad`}
        className={cn(
          '-ml-2 flex min-h-11 min-w-0 items-center gap-2 rounded-full py-1 pr-3 pl-2 text-left before:bg-foreground',
          'transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-[0.97]',
          STATE_LAYER,
        )}
      >
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
          <Icon name="mapPin" className="size-5" />
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="text-xs text-muted">Estás en</span>
          <span className="flex items-center gap-0.5 font-display text-lg font-semibold">
            <span className="truncate">{current.name}</span>
            <Icon name="chevronDown" className="size-5 shrink-0 text-muted" />
          </span>
        </span>
      </button>
      <Sheet controls={dialog} title="Elegí tu localidad" description={`${APP_NAME} te muestra los remises, colectivos y viajes de ese pueblo.`}>
        <TownPicker towns={towns} current={current.slug} onNavigate={() => dialog.close()} />
      </Sheet>
    </>
  )
}
