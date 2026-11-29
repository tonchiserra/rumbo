import { beforeEach, describe, expect, it, vi } from 'vitest'

const { userFromClient, rpc, single, invalidateVisibility } = vi.hoisted(() => ({
  userFromClient: vi.fn(),
  rpc: vi.fn(),
  single: vi.fn(),
  invalidateVisibility: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`)
  },
}))
vi.mock('@/lib/auth/session', () => ({ userFromClient }))
vi.mock('@/lib/actions/invalidate', () => ({ invalidateVisibility }))
vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: async () => {
    const query = { select: () => query, eq: () => query, single }
    return { rpc, from: () => query }
  },
}))

import { claimInvitation } from './actions'

const TOKEN = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJ0123-_6'
const NEW_USER = { id: 'u3', email: 'new@test.local', role: 'driver' as const }

function claimForm({ token = TOKEN, consent = true }: { token?: string; consent?: boolean } = {}): FormData {
  const form = new FormData()
  form.set('token', token)
  if (consent) form.set('consent', 'on')
  return form
}

beforeEach(() => {
  vi.clearAllMocks()
  userFromClient.mockResolvedValue(NEW_USER)
  rpc.mockResolvedValue({ data: 'd10', error: null })
  single.mockResolvedValue({ data: { town_id: 't1' }, error: null })
})

describe('claimInvitation', () => {
  it('claims the profile, invalidates the town by visibility and goes to /panel', async () => {
    await expect(claimInvitation(null, claimForm())).rejects.toThrow('NEXT_REDIRECT /panel')
    expect(rpc).toHaveBeenCalledWith('claim_invitation', { p_token: TOKEN })
    expect(invalidateVisibility).toHaveBeenCalledWith('t1', 'd10')
  })

  it('needs a session', async () => {
    userFromClient.mockResolvedValue(null)
    expect(await claimInvitation(null, claimForm())).toMatchObject({ ok: false, error: { code: 'unauthenticated' } })
    expect(rpc).not.toHaveBeenCalled()
  })

  it('refuses the admin account', async () => {
    userFromClient.mockResolvedValue({ id: 'u0', email: 'admin@test.local', role: 'admin' })
    expect(await claimInvitation(null, claimForm())).toEqual({
      ok: false,
      error: { code: 'forbidden', message: 'Con la cuenta de administración no podés tomar un perfil de conductor.' },
    })
    expect(rpc).not.toHaveBeenCalled()
  })

  it('asks for the consent before calling the database', async () => {
    const result = await claimInvitation(null, claimForm({ consent: false }))
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'invalid', fields: { consent: 'Para tomar tu perfil tenés que aceptar que se publiquen tus datos.' } },
    })
    expect(rpc).not.toHaveBeenCalled()
  })

  it('explains an invitation that is not valid anymore (the database returns null)', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    expect(await claimInvitation(null, claimForm())).toEqual({
      ok: false,
      error: { code: 'invalid', message: 'La invitación no es válida, ya se usó o venció. Pedile una nueva a la administración.' },
    })
    expect(invalidateVisibility).not.toHaveBeenCalled()
  })

  it('explains the attempt limit (54000)', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '54000', message: 'Too many claim attempts, try again later' } })
    expect(await claimInvitation(null, claimForm())).toEqual({
      ok: false,
      error: { code: 'rate-limited', message: 'Hiciste demasiados intentos. Probá de nuevo en una hora.' },
    })
  })

  it('still goes to /panel when the town cannot be read after claiming', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    single.mockResolvedValue({ data: null, error: { code: 'PGRST116', message: 'no rows' } })
    await expect(claimInvitation(null, claimForm())).rejects.toThrow('NEXT_REDIRECT /panel')
    expect(invalidateVisibility).not.toHaveBeenCalled()
    expect(log.mock.calls.flat().join(' ')).not.toContain(TOKEN)
    log.mockRestore()
  })
})
