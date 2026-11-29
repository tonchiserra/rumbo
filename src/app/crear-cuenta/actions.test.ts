import { beforeEach, describe, expect, it, vi } from 'vitest'

const { signUp, headers } = vi.hoisted(() => ({ signUp: vi.fn(), headers: vi.fn() }))

vi.mock('next/headers', () => ({ headers }))
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`)
  },
}))
vi.mock('@/lib/supabase/server', () => ({ createServerSupabaseClient: async () => ({ auth: { signUp } }) }))

import { INITIAL_AUTH_FORM_STATE } from '@/lib/auth/forms'
import { signUpWithEmail } from './actions'

const ORIGIN = 'http://localhost:3000'

function signUpForm(returnTo?: string): FormData {
  const form = new FormData()
  form.set('email', 'nueva@test.local')
  form.set('password', 'remis2026ok')
  form.set('confirmPassword', 'remis2026ok')
  if (returnTo !== undefined) form.set('returnTo', returnTo)
  return form
}

/** The `next` of the confirmation link that signUp was asked to email. */
function emailedNext(): string | null {
  const [{ options }] = signUp.mock.calls.at(-1) as [{ options?: { emailRedirectTo: string } }]
  if (!options) return null
  const url = new URL(options.emailRedirectTo)
  expect(`${url.origin}${url.pathname}`).toBe(`${ORIGIN}/auth/confirmar`)
  return url.searchParams.get('next')
}

beforeEach(() => {
  vi.clearAllMocks()
  headers.mockResolvedValue(new Headers({ origin: ORIGIN }))
  signUp.mockResolvedValue({ data: { user: { id: 'u9' }, session: null }, error: null })
})

describe('signUpWithEmail', () => {
  it('without a return path, the confirmation link goes on to /registro', async () => {
    const state = await signUpWithEmail(INITIAL_AUTH_FORM_STATE, signUpForm())
    expect(state).toEqual({ email: 'nueva@test.local', result: { ok: true, data: undefined } })
    expect(emailedNext()).toBe('/registro')
  })

  it('carries a safe return path, so the new account comes back to the invitation', async () => {
    await signUpWithEmail(INITIAL_AUTH_FORM_STATE, signUpForm('/reclamar/AbC_-123'))
    expect(emailedNext()).toBe('/reclamar/AbC_-123')
  })

  it.each(['https://evil.example/reclamar/x', '//evil.example', '/ingresar?volver=/panel', '/auth/confirmar?next=/panel', ''])(
    'checks the hidden field again and ignores %j',
    async (returnTo) => {
      await signUpWithEmail(INITIAL_AUTH_FORM_STATE, signUpForm(returnTo))
      expect(emailedNext()).toBe('/registro')
    },
  )

  it('does not call Auth when the form is invalid', async () => {
    const form = signUpForm('/reclamar/AbC_-123')
    form.set('confirmPassword', 'otra2026ok')
    const state = await signUpWithEmail(INITIAL_AUTH_FORM_STATE, form)
    expect(state.result).toMatchObject({ ok: false, error: { code: 'invalid' } })
    expect(signUp).not.toHaveBeenCalled()
  })

  it('goes straight to the return path when Auth already signed the account in (confirmations off)', async () => {
    signUp.mockResolvedValue({ data: { user: { id: 'u9' }, session: { access_token: 'x' } }, error: null })
    await expect(signUpWithEmail(INITIAL_AUTH_FORM_STATE, signUpForm('/reclamar/AbC_-123'))).rejects.toThrow(
      'NEXT_REDIRECT /reclamar/AbC_-123',
    )
    await expect(signUpWithEmail(INITIAL_AUTH_FORM_STATE, signUpForm())).rejects.toThrow('NEXT_REDIRECT /registro')
  })

  it('without an origin, lets Auth fall back to its Site URL', async () => {
    headers.mockResolvedValue(new Headers())
    await signUpWithEmail(INITIAL_AUTH_FORM_STATE, signUpForm('/reclamar/AbC_-123'))
    expect(emailedNext()).toBeNull()
  })
})
