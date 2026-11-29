import { describe, expect, it } from 'vitest'
import { toAdminDestinations, toAdminDriver, toDriverState, toDutyShiftRecord, type AdminDriverRow } from './mappers'

const NOW = new Date('2026-11-30T12:00:00Z')

const ROW: AdminDriverRow = {
  id: '00000000-0000-4000-8000-000000000109',
  slug: 'ivan-molina',
  name: 'Iván Molina',
  phone: '+5493476000109',
  whatsapp: null,
  vehicle_make: 'Fiat',
  vehicle_model: 'Siena',
  vehicle_color: 'Verde',
  vehicle_seats: 4,
  status: 'active',
  visible: false,
  source: 'admin',
  consented_at: null,
  user_id: null,
  created_at: '2026-11-01T12:00:00+00:00',
  invitations: [
    { expires_at: '2026-12-03T12:00:00+00:00', used_at: null },
    { expires_at: '2026-12-05T12:00:00+00:00', used_at: null },
    { expires_at: '2026-11-20T12:00:00+00:00', used_at: null }, // expired
    { expires_at: '2026-12-06T12:00:00+00:00', used_at: '2026-11-29T12:00:00+00:00' }, // used
  ],
}

describe('toAdminDriver', () => {
  it('maps the row and keeps the newest invitation that can still be used', () => {
    expect(toAdminDriver(ROW, NOW)).toEqual({
      id: '00000000-0000-4000-8000-000000000109',
      slug: 'ivan-molina',
      name: 'Iván Molina',
      phone: '+5493476000109',
      whatsapp: null,
      vehicle: 'Fiat Siena · Verde · 4 lugares',
      status: 'active',
      visible: false,
      source: 'admin',
      consentedAt: null,
      hasAccount: false,
      createdAt: '2026-11-01T12:00:00+00:00',
      invitationExpiresAt: '2026-12-05T12:00:00+00:00',
    })
  })

  it('a claimed profile has an account and no pending invitation', () => {
    const driver = toAdminDriver({ ...ROW, user_id: '30000000-0000-4000-8000-00000000000a' }, NOW)
    expect(driver.hasAccount).toBe(true)
    expect(driver.invitationExpiresAt).toBeNull()
  })
})

describe('toDriverState', () => {
  it('keeps what the admin rules need, plus the town for the invalidation', () => {
    expect(
      toDriverState({
        id: 'd1',
        town_id: 't1',
        name: 'Carla Díaz',
        status: 'pending',
        visible: false,
        consented_at: '2026-11-28T10:00:00+00:00',
        user_id: 'u1',
      }),
    ).toEqual({
      id: 'd1',
      townId: 't1',
      name: 'Carla Díaz',
      status: 'pending',
      visible: false,
      consentedAt: '2026-11-28T10:00:00+00:00',
      hasAccount: true,
    })
  })
})

describe('toDutyShiftRecord', () => {
  it('maps a duty shift row', () => {
    expect(toDutyShiftRecord({ date: '2026-12-01', period: 'night', driver_id: 'd1' })).toEqual({
      date: '2026-12-01',
      period: 'night',
      driverId: 'd1',
    })
  })
})

describe('toAdminDestinations', () => {
  it('keeps the order of the destinations and attaches the base fare of each one', () => {
    expect(
      toAdminDestinations(
        [
          { id: 'a', name: 'Dentro del pueblo', sort_order: 1 },
          { id: 'b', name: 'Rosario', sort_order: 2 },
        ],
        [{ destination_id: 'b', price: 45000, updated_at: '2026-11-29T12:00:00+00:00' }],
      ),
    ).toEqual([
      { id: 'a', name: 'Dentro del pueblo', sortOrder: 1, baseFare: null },
      { id: 'b', name: 'Rosario', sortOrder: 2, baseFare: { price: 45000, updatedAt: '2026-11-29T12:00:00+00:00' } },
    ])
  })
})
