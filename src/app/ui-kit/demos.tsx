'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, Sheet, useDialog } from '@/components/ui/dialog'
import { RadioGroup } from '@/components/ui/radio-group'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Stepper } from '@/components/ui/stepper'
import { Switch } from '@/components/ui/switch'

/** Client-side pieces of /ui-kit: each one keeps its own state so it can be tried. */

export function ControlsDemo() {
  const [period, setPeriod] = useState<'day' | 'night'>('day')
  const [available, setAvailable] = useState(true)
  const [option, setOption] = useState<'1h' | '2h' | 'shift'>('1h')
  return (
    <div className="flex flex-col gap-6">
      <SegmentedControl
        label="Franja"
        name="ui-kit-period"
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'day', label: 'Día · 6 a 22' },
          { value: 'night', label: 'Noche · 22 a 6' },
        ]}
      />
      <Switch
        label="Disponible"
        description="Te ven en «Disponibles ahora»."
        checked={available}
        onChange={(event) => setAvailable(event.target.checked)}
      />
      <Stepper label="Lugares libres" min={0} max={4} defaultValue={2} />
      <RadioGroup
        legend="Disponible por"
        name="ui-kit-option"
        value={option}
        onChange={setOption}
        options={[
          { value: '1h', label: '1 hora' },
          { value: '2h', label: '2 horas' },
          { value: 'shift', label: 'Hasta el cambio de turno', description: 'A las 22:00' },
        ]}
      />
    </div>
  )
}

export function OverlaysDemo() {
  const confirm = useDialog()
  const sheet = useDialog()
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={confirm.open}>
        Abrir diálogo
      </Button>
      <Button variant="secondary" onClick={sheet.open}>
        Abrir hoja
      </Button>

      <Dialog
        controls={confirm}
        title="¿Cancelar el viaje?"
        description="Deja de aparecer en el sitio. Si alguien ya reservó, avisale por WhatsApp."
        footer={
          <>
            <Button variant="ghost" autoFocus onClick={() => confirm.close()}>
              Volver
            </Button>
            <Button onClick={() => confirm.close()}>Sí, cancelar viaje</Button>
          </>
        }
      />

      <Sheet controls={sheet} title="Elegí un conductor" description="Martes 1 de diciembre · Día">
        <ul className="flex flex-col gap-2">
          {['Ana Pérez', 'Bruno Gómez', 'Diego Ruiz'].map((name) => (
            <li key={name}>
              <Button variant="secondary" fullWidth className="justify-start" onClick={() => sheet.close()}>
                {name}
              </Button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}
