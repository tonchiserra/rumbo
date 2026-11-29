import { beforeEach, describe, expect, it, vi } from 'vitest'

const { redirect, requireUser, createServerSupabaseClient } = vi.hoisted(() => ({
  // Like next/navigation: redirect() throws, so nothing after it runs.
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`)
  }),
  requireUser: vi.fn(),
  createServerSupabaseClient: vi.fn(),
}))

vi.mock('server-only', () => ({}))
vi.mock('next/navigation', () => ({ redirect }))
vi.mock('./session', () => ({ requireUser, userFromClient: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ createServerSupabaseClient }))

import { requireDriver, requireUnregisteredUser } from './driver'

const DRIVER_ROW = {
  id: 'd1',
  slug: 'ana-perez',
  name: 'Ana Pérez',
  photo_path: null,
  phone: '+5493476000101',
  whatsapp: null,
  bio: null,
  vehicle_make: 'Toyota',
  vehicle_model: 'Etios',
  vehicle_color: 'Gris',
  vehicle_seats: 4,
  status: 'active',
  visible: true,
  driver_services: [{ services: { slug: 'dentro-del-pueblo' } }],
  towns: {
    id: 't1',
    slug: 'totoras',
    name: 'Totoras',
    province: 'Santa Fe',
    time_zone: 'America/Argentina/Buenos_Aires',
    day_shift_start: '06:00',
    night_shift_start: '18:00',
  },
}

/** A session client whose own-driver query returns `row`. */
function clientReturning(row: typeof DRIVER_ROW | null) {
  const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data: row, error: null }) }
  const from = vi.fn(() => query)
  createServerSupabaseClient.mockResolvedValue({ from })
  return from
}

const DRIVER_USER = { id: 'u1', email: 'ana@test.local', role: 'driver' as const }
const ADMIN_USER = { id: 'u0', email: 'admin@test.local', role: 'admin' as const }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('requireDriver', () => {
  it('returns the signed-in driver and their profile', async () => {
    requireUser.mockResolvedValue(DRIVER_USER)
    clientReturning(DRIVER_ROW)
    const { user, driver } = await requireDriver('/panel/guardias')
    expect(requireUser).toHaveBeenCalledWith('/panel/guardias')
    expect(user).toBe(DRIVER_USER)
    expect(driver).toMatchObject({ id: 'd1', slug: 'ana-perez', services: ['dentro-del-pueblo'], town: { slug: 'totoras' } })
  })

  it('sends a user without a driver profile to /registro', async () => {
    requireUser.mockResolvedValue(DRIVER_USER)
    clientReturning(null)
    await expect(requireDriver('/panel')).rejects.toThrow('NEXT_REDIRECT /registro')
  })

  it('sends the admin to /admin/conductores without looking for a driver profile', async () => {
    requireUser.mockResolvedValue(ADMIN_USER)
    const from = clientReturning(DRIVER_ROW)
    await expect(requireDriver('/panel/guardias')).rejects.toThrow('NEXT_REDIRECT /admin/conductores')
    expect(from).not.toHaveBeenCalled()
  })

  it('lets requireUser handle a missing session', async () => {
    requireUser.mockRejectedValue(new Error('NEXT_REDIRECT /ingresar?volver=%2Fpanel'))
    await expect(requireDriver('/panel')).rejects.toThrow('NEXT_REDIRECT /ingresar?volver=%2Fpanel')
  })
})

describe('requireUnregisteredUser (/registro)', () => {
  it('lets a user without a driver profile register', async () => {
    requireUser.mockResolvedValue(DRIVER_USER)
    clientReturning(null)
    await expect(requireUnregisteredUser('/registro')).resolves.toBe(DRIVER_USER)
    expect(redirect).not.toHaveBeenCalled()
  })

  it('sends a user who is already a driver to /panel', async () => {
    requireUser.mockResolvedValue(DRIVER_USER)
    clientReturning(DRIVER_ROW)
    await expect(requireUnregisteredUser('/registro')).rejects.toThrow('NEXT_REDIRECT /panel')
  })

  it('sends the admin to /admin/conductores instead of offering the registration', async () => {
    requireUser.mockResolvedValue(ADMIN_USER)
    const from = clientReturning(null)
    await expect(requireUnregisteredUser('/registro')).rejects.toThrow('NEXT_REDIRECT /admin/conductores')
    expect(from).not.toHaveBeenCalled()
  })
})
