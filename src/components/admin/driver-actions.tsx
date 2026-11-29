'use client'

import {
  approveDriver,
  hideDriver,
  reactivateDriver,
  recordDriverConsent,
  rejectDriver,
  showDriver,
  suspendDriver,
} from '@/app/admin/conductores/actions'
import { firstName } from '@/lib/domain/contact'
import { availableDriverActions, type DriverAdminState } from '@/lib/domain/driver-admin'
import { ActionButton } from './action-button'

export type DriverActionsDriver = DriverAdminState & { id: string; name: string }

/** The buttons of a driver card. Each Server Action checks the state again (spec 9.4). */
export function DriverActions({ driver }: { driver: DriverActionsDriver }) {
  const actions = availableDriverActions(driver)
  const first = firstName(driver.name)
  return (
    <div className="flex flex-wrap gap-2">
      {actions.includes('approve') ? (
        <ActionButton run={() => approveDriver(driver.id)} label="Aprobar" labelSuffix={driver.name} tone="primary" />
      ) : null}
      {actions.includes('reject') ? (
        <ActionButton
          run={() => rejectDriver(driver.id)}
          label="Rechazar"
          labelSuffix={driver.name}
          tone="danger"
          confirm={{
            title: `¿Rechazar a ${driver.name}?`,
            description: 'Se borran su registro y su foto. Si quiere, puede volver a registrarse.',
            confirmLabel: 'Rechazar',
          }}
        />
      ) : null}
      {actions.includes('record-consent') ? (
        <ActionButton
          run={() => recordDriverConsent(driver.id)}
          label="Registrar consentimiento"
          labelSuffix={`de ${driver.name}`}
          confirm={{
            title: `¿${first} aceptó publicar sus datos?`,
            description: `Confirmalo solo si ${first} te dijo que está de acuerdo. Su perfil va a quedar visible en el sitio.`,
            confirmLabel: 'Sí, aceptó',
          }}
        />
      ) : null}
      {actions.includes('show') ? (
        <ActionButton run={() => showDriver(driver.id)} label="Mostrar perfil" labelSuffix={`de ${driver.name}`} />
      ) : null}
      {actions.includes('hide') ? (
        <ActionButton run={() => hideDriver(driver.id)} label="Ocultar perfil" labelSuffix={`de ${driver.name}`} />
      ) : null}
      {actions.includes('suspend') ? (
        <ActionButton
          run={() => suspendDriver(driver.id)}
          label="Suspender"
          labelSuffix={driver.name}
          tone="danger"
          confirm={{
            title: `¿Suspender a ${driver.name}?`,
            description:
              'Deja de aparecer en el sitio y no puede cambiar nada de su perfil. Sus guardias quedan marcadas para reasignar.',
            confirmLabel: 'Suspender',
          }}
        />
      ) : null}
      {actions.includes('reactivate') ? (
        <ActionButton run={() => reactivateDriver(driver.id)} label="Reactivar" labelSuffix={driver.name} />
      ) : null}
    </div>
  )
}
