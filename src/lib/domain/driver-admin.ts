/** public.driver_status */
export type DriverStatus = 'pending' | 'active' | 'suspended'

/** What the admin needs to know about a driver to decide what can be done with them. */
export type DriverAdminState = {
  status: DriverStatus
  visible: boolean
  consentedAt: string | null
  /** The profile was claimed: it has a user_id. */
  hasAccount: boolean
}

export type DriverAction =
  | 'approve'
  | 'reject'
  | 'invite'
  | 'record-consent'
  | 'show'
  | 'hide'
  | 'suspend'
  | 'reactivate'

/**
 * Actions the admin can take on a driver (spec 8.5 and 9.4). The Server Actions check this same list
 * against the row as it is in the database, so a stale screen cannot apply an action that no longer fits.
 */
export function availableDriverActions(driver: DriverAdminState): DriverAction[] {
  if (driver.status === 'pending') return ['approve', 'reject']
  const actions: DriverAction[] = []
  // claim_invitation() refuses suspended drivers: inviting them would only produce a useless link.
  if (driver.status === 'active' && !driver.hasAccount) actions.push('invite')
  // drivers_visible_requires_consent: without consent the only way to visible is recording it.
  if (driver.consentedAt === null) actions.push('record-consent')
  else actions.push(driver.visible ? 'hide' : 'show')
  actions.push(driver.status === 'active' ? 'suspend' : 'reactivate')
  return actions
}

export function statusLabel(status: DriverStatus): 'Pendiente' | 'Activo' | 'Suspendido' {
  if (status === 'pending') return 'Pendiente'
  return status === 'active' ? 'Activo' : 'Suspendido'
}

export type Badge = { label: string; tone: 'neutral' | 'positive' | 'warning' }

export function driverBadges(driver: DriverAdminState): Badge[] {
  const badges: Badge[] = [{ label: statusLabel(driver.status), tone: driver.status === 'active' ? 'positive' : 'warning' }]
  if (driver.status === 'pending') return badges
  badges.push(driver.visible ? { label: 'Visible', tone: 'positive' } : { label: 'Oculto', tone: 'neutral' })
  if (!driver.hasAccount) badges.push({ label: 'Sin cuenta', tone: 'neutral' })
  if (driver.consentedAt === null) badges.push({ label: 'Sin consentimiento', tone: 'warning' })
  return badges
}

/** Pending signups first, oldest first (they are reviewed in order); the rest, active before suspended, by name. */
export function splitForAdmin<T extends { name: string; status: DriverStatus; createdAt: string }>(
  drivers: readonly T[],
): { pending: T[]; others: T[] } {
  const pending = drivers
    .filter((driver) => driver.status === 'pending')
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
  const rank = (status: DriverStatus) => (status === 'active' ? 0 : 1)
  const others = drivers
    .filter((driver) => driver.status !== 'pending')
    .sort((a, b) => rank(a.status) - rank(b.status) || a.name.localeCompare(b.name, 'es'))
  return { pending, others }
}
