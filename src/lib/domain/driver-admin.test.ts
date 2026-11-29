import { describe, expect, it } from 'vitest'
import { availableDriverActions, driverBadges, splitForAdmin, statusLabel, type DriverAdminState } from './driver-admin'

// Loaded by the admin: active, hidden, no consent and no account yet (spec 8.5).
const LOADED_BY_ADMIN: DriverAdminState = { status: 'active', visible: false, consentedAt: null, hasAccount: false }
// Claimed through an invitation: visible, with consent and an account.
const CLAIMED: DriverAdminState = { status: 'active', visible: true, consentedAt: '2026-11-20T12:00:00Z', hasAccount: true }

describe('availableDriverActions', () => {
  it('a pending signup can only be approved or rejected', () => {
    expect(availableDriverActions({ ...CLAIMED, status: 'pending', visible: false })).toEqual(['approve', 'reject'])
  })

  it('a driver loaded by the admin can be invited, have their consent recorded or be suspended', () => {
    expect(availableDriverActions(LOADED_BY_ADMIN)).toEqual(['invite', 'record-consent', 'suspend'])
  })

  it('a claimed, visible driver can be hidden or suspended', () => {
    expect(availableDriverActions(CLAIMED)).toEqual(['hide', 'suspend'])
  })

  it('a hidden driver who gave consent can be shown again', () => {
    expect(availableDriverActions({ ...CLAIMED, visible: false })).toEqual(['show', 'suspend'])
  })

  it('a suspended driver is reactivated, never invited (claim_invitation refuses them)', () => {
    expect(availableDriverActions({ ...LOADED_BY_ADMIN, status: 'suspended' })).toEqual(['record-consent', 'reactivate'])
  })
})

describe('statusLabel', () => {
  it('names each status in Spanish', () => {
    expect(statusLabel('pending')).toBe('Pendiente')
    expect(statusLabel('active')).toBe('Activo')
    expect(statusLabel('suspended')).toBe('Suspendido')
  })
})

describe('driverBadges', () => {
  it('summarizes a driver loaded by the admin', () => {
    expect(driverBadges(LOADED_BY_ADMIN)).toEqual([
      { label: 'Activo', tone: 'positive' },
      { label: 'Oculto', tone: 'neutral' },
      { label: 'Sin cuenta', tone: 'neutral' },
      { label: 'Sin consentimiento', tone: 'warning' },
    ])
  })

  it('a pending signup only shows its status', () => {
    expect(driverBadges({ ...CLAIMED, status: 'pending', visible: false })).toEqual([{ label: 'Pendiente', tone: 'warning' }])
  })

  it('a suspended driver shows the status as a warning', () => {
    expect(driverBadges({ ...CLAIMED, status: 'suspended' })).toEqual([
      { label: 'Suspendido', tone: 'warning' },
      { label: 'Visible', tone: 'positive' },
    ])
  })
})

describe('splitForAdmin', () => {
  it('puts the oldest signups first and the active drivers before the suspended ones', () => {
    const drivers = [
      { name: 'Zoe Díaz', status: 'active' as const, createdAt: '2026-11-01T00:00:00Z' },
      { name: 'Bruno Gómez', status: 'suspended' as const, createdAt: '2026-11-01T00:00:00Z' },
      { name: 'Pía Ríos', status: 'pending' as const, createdAt: '2026-11-28T00:00:00Z' },
      { name: 'Ana Pérez', status: 'active' as const, createdAt: '2026-11-02T00:00:00Z' },
      { name: 'Omar Paz', status: 'pending' as const, createdAt: '2026-11-27T00:00:00Z' },
    ]
    const { pending, others } = splitForAdmin(drivers)
    expect(pending.map((driver) => driver.name)).toEqual(['Omar Paz', 'Pía Ríos'])
    expect(others.map((driver) => driver.name)).toEqual(['Ana Pérez', 'Zoe Díaz', 'Bruno Gómez'])
  })
})
