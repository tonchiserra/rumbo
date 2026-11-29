import { beforeEach, describe, expect, it, vi } from 'vitest'

const { userFromClient, createServerSupabaseClient, getTown } = vi.hoisted(() => ({
  userFromClient: vi.fn(),
  createServerSupabaseClient: vi.fn(),
  getTown: vi.fn(),
}))

vi.mock('server-only', () => ({}))
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`)
  },
}))
vi.mock('@/lib/auth/session', () => ({ userFromClient }))
vi.mock('@/lib/supabase/server', () => ({ createServerSupabaseClient }))
vi.mock('@/lib/data/towns', () => ({ getTown }))

import { registerDriver } from './actions'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('registerDriver', () => {
  it('refuses the admin before reading the form or writing anything', async () => {
    const from = vi.fn()
    createServerSupabaseClient.mockResolvedValue({ from })
    userFromClient.mockResolvedValue({ id: 'u0', email: 'admin@test.local', role: 'admin' })

    const result = await registerDriver(null, new FormData())

    expect(result).toEqual({
      ok: false,
      error: { code: 'forbidden', message: 'Con la cuenta de administración no podés registrarte como conductor.' },
    })
    expect(from).not.toHaveBeenCalled()
    expect(getTown).not.toHaveBeenCalled()
  })

  it('asks a user without a session to sign in again', async () => {
    createServerSupabaseClient.mockResolvedValue({ from: vi.fn() })
    userFromClient.mockResolvedValue(null)
    const result = await registerDriver(null, new FormData())
    expect(result).toMatchObject({ ok: false, error: { code: 'unauthenticated' } })
  })
})
