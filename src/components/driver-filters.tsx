'use client'

import { useRouter } from 'next/navigation'
import { startTransition, useState } from 'react'
import { Button, ButtonLink } from '@/components/ui/button'
import { Sheet, useDialog } from '@/components/ui/dialog'
import { RadioGroup } from '@/components/ui/radio-group'
import { driversText } from '@/lib/domain/directory'

export type ServiceOption = { slug: string; name: string; count: number }

const ALL = ''

/**
 * Filters of the drivers directory in a panel (a bottom sheet; a centered dialog from `sm` up).
 * On the page: the "Filtros" button (with how many are on) and the count, and below them the active
 * filter as a removable pill. The choice lives in the URL (`?servicio=…`), so it is shareable and survives a reload;
 * it is applied with "Ver N conductores", which already says what you will get.
 */
export function DriverFilters({
  base,
  services,
  active,
  total,
}: {
  /** The directory path, without search params. */
  base: string
  services: ServiceOption[]
  active: string | null
  total: number
}) {
  const panel = useDialog()
  const router = useRouter()
  const [choice, setChoice] = useState(active ?? ALL)
  const current = services.find((service) => service.slug === active) ?? null
  const chosenCount = choice === ALL ? total : (services.find((service) => service.slug === choice)?.count ?? 0)

  function open() {
    setChoice(active ?? ALL)
    panel.open()
  }

  function apply() {
    panel.close()
    if (choice === (active ?? ALL)) return
    startTransition(() => router.push(choice === ALL ? base : `${base}?servicio=${choice}`, { scroll: false }))
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" size="sm" icon="filter" aria-haspopup="dialog" onClick={open}>
          Filtros
          {current ? (
            <span className="flex size-5 items-center justify-center rounded-full bg-accent text-xs text-white">
              1<span className="sr-only"> activo</span>
            </span>
          ) : null}
        </Button>
        <p className="text-sm text-muted">{driversText(current ? current.count : total)}</p>
      </div>
      {current ? (
        <ButtonLink href={base} scroll={false} variant="soft" size="sm" iconEnd="close" className="self-start motion-safe:animate-rise">
          <span className="sr-only">Quitar el filtro </span>
          {current.name}
        </ButtonLink>
      ) : null}

      <Sheet
        controls={panel}
        title="Filtros"
        footer={
          <>
            <Button variant="ghost" onClick={() => setChoice(ALL)} disabled={choice === ALL}>
              Limpiar
            </Button>
            <Button onClick={apply}>Ver {driversText(chosenCount)}</Button>
          </>
        }
      >
        <RadioGroup
          legend="Servicio"
          name="servicio"
          value={choice}
          onChange={setChoice}
          options={[
            { value: ALL, label: 'Todos', description: driversText(total) },
            ...services.map((service) => ({
              value: service.slug,
              label: service.name,
              description: driversText(service.count),
            })),
          ]}
        />
      </Sheet>
    </div>
  )
}
