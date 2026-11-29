'use client'

import { addDriver } from '@/app/admin/conductores/actions'
import { DriverFields, EMPTY_DRIVER_FIELDS } from '@/components/forms/driver-fields'
import { ResultNotice } from '@/components/forms/result-notice'
import { SubmitButton } from '@/components/forms/submit-button'
import { useFormAction } from '@/components/forms/use-form-action'
import type { Service } from '@/lib/data/types'
import { buttonClass } from './styles'

/** What addDriver returns on success. */
type AddedDriver = { id: string; name: string }

/**
 * The admin loads a driver (spec 8.5): active and hidden until they claim the invitation or the admin
 * records their consent. Same fields and validation as /registro (DriverFields, readDriverForm).
 */
export function AddDriverForm({ services }: { services: Service[] }) {
  // A failed submission keeps what was typed; `version` grows on success and remounts the fields empty.
  const { result, version, onSubmit, pending } = useFormAction<AddedDriver>((_previous, form) => addDriver(form))
  const errors = result && !result.ok ? (result.error.fields ?? {}) : {}

  return (
    // method="post": a submission before hydration must not put the driver's data in the URL.
    <form onSubmit={onSubmit} method="post" aria-label="Agregar conductor" className="flex flex-col gap-4">
      <DriverFields key={version} services={services} values={EMPTY_DRIVER_FIELDS} errors={errors} />
      <p className="text-sm opacity-80">
        Queda activo pero oculto: aparece en el sitio cuando reclama su invitación o cuando registrás que aceptó
        publicar sus datos. Ya lo podés poner de guardia.
      </p>
      <ResultNotice
        result={result}
        success={result?.ok ? `Listo: cargamos a ${result.data.name}. Generá su invitación desde la lista.` : undefined}
      />
      <SubmitButton pending={pending} pendingLabel="Agregando…" className={buttonClass('primary')}>
        Agregar conductor
      </SubmitButton>
    </form>
  )
}
