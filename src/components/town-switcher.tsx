'use client'

import { Icon } from '@/components/icon'
import { TownPicker } from '@/components/town-picker'
import { cn } from '@/components/ui/cn'
import { Sheet, useDialog } from '@/components/ui/dialog'
import { STATE_LAYER } from '@/components/ui/state-layer'
import { APP_NAME } from '@/lib/config/app'
import type { TownOption } from '@/lib/data/types'

/**
 * The location button at the top of the home page (a small pin, "Totoras" and ⌄), muted, so "¿A dónde
 * vas?" right below is what stands out. It opens a sheet with the towns; picking another one goes to
 * its home page.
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
          '-ml-3 inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted before:bg-foreground',
          'transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-[0.97]',
          STATE_LAYER,
        )}
      >
        <Icon name="mapPin" className="size-4 shrink-0 text-accent-ink" />
        <span className="truncate">{current.name}</span>
        <Icon name="chevronDown" className="size-4 shrink-0" />
      </button>
      <Sheet controls={dialog} title="Elegí tu localidad" description={`${APP_NAME} te muestra los remises, colectivos y viajes de ese pueblo.`}>
        <TownPicker towns={towns} current={current.slug} onNavigate={() => dialog.close()} />
      </Sheet>
    </>
  )
}
