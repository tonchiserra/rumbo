import { describe, expect, it } from 'vitest'
import { confirmRedirectUrl, parseConfirmation } from './confirm'

function parse(query: string) {
  return parseConfirmation(new URLSearchParams(query))
}

const HASH = 'pkce_0123456789abcdef0123456789abcdef0123456789abcdef01234567'

describe('parseConfirmation', () => {
  it('reads a token hash link from our templates', () => {
    expect(parse(`token_hash=${HASH}&type=email&next=/registro`)).toEqual({
      kind: 'token-hash',
      tokenHash: HASH,
      type: 'email',
      next: '/registro',
    })
    expect(parse(`token_hash=${HASH}&type=recovery&next=%2Fnueva-contrasena`)).toEqual({
      kind: 'token-hash',
      tokenHash: HASH,
      type: 'recovery',
      next: '/nueva-contrasena',
    })
  })

  it('without a usable next, a recovery goes to /nueva-contrasena and a confirmation by case', () => {
    expect(parse(`token_hash=${HASH}&type=recovery`)).toMatchObject({ next: '/nueva-contrasena' })
    expect(parse(`token_hash=${HASH}&type=email`)).toMatchObject({ next: null })
    expect(parse(`token_hash=${HASH}&type=recovery&next=https://evil.example`)).toMatchObject({ next: '/nueva-contrasena' })
  })

  it.each(['https://evil.example/panel', '//evil.example', '/\\evil.example', '/auth/confirmar', '/ingresar', 'panel'])(
    'never redirects to the unsafe next %j',
    (next) => {
      expect(parse(`token_hash=${HASH}&type=email&next=${encodeURIComponent(next)}`)).toMatchObject({ next: null })
      expect(parse(`code=abc&next=${encodeURIComponent(next)}`)).toMatchObject({ next: null })
    },
  )

  it('falls back to a PKCE code from the default templates', () => {
    expect(parse('code=34e770dd-9ff9-416c-87fa-43b31d7ef225&next=%2Fregistro')).toEqual({
      kind: 'code',
      code: '34e770dd-9ff9-416c-87fa-43b31d7ef225',
      flowId: null,
      next: '/registro',
    })
    expect(parse('code=abc&sb_flow_id=flow-1')).toMatchObject({ kind: 'code', flowId: 'flow-1', next: null })
    expect(parse('code=abc&sb_flow_id=bad%20id')).toMatchObject({ flowId: null })
  })

  it.each([
    '',
    'next=/registro',
    `token_hash=${HASH}`,
    `token_hash=${HASH}&type=signup`,
    `token_hash=${HASH}&type=magiclink`,
    `token_hash=${HASH}&type=invite`,
    'token_hash=&type=email',
    'token_hash=with%20space&type=email',
    `token_hash=${'a'.repeat(513)}&type=email`,
    `token_hash=bad%20hash&type=email&code=abc`,
    'code=',
    'code=%3Cscript%3E',
    'error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
  ])('rejects %j', (query) => {
    expect(parse(query)).toBeNull()
  })
})

describe('confirmRedirectUrl', () => {
  it('comes back to /auth/confirmar with the encoded next', () => {
    expect(confirmRedirectUrl('http://localhost:3000', '/registro')).toBe('http://localhost:3000/auth/confirmar?next=%2Fregistro')
    expect(confirmRedirectUrl('https://rumbo.vercel.app', '/nueva-contrasena')).toBe(
      'https://rumbo.vercel.app/auth/confirmar?next=%2Fnueva-contrasena',
    )
  })
})
