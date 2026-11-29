import { describe, expect, it } from 'vitest'
import { postSignInPath, safeReturnPath, signInPath, signUpPath } from './return-path'

describe('safeReturnPath', () => {
  it.each([
    ['/panel', '/panel'],
    ['/panel/viajes?duplicar=abc', '/panel/viajes?duplicar=abc'],
    ['/reclamar/AbC_-123', '/reclamar/AbC_-123'],
    ['/panel/../admin', '/admin'],
  ])('accepts %s', (value, expected) => {
    expect(safeReturnPath(value)).toBe(expected)
  })

  it.each([
    'https://evil.example/panel',
    '//evil.example',
    '/\\evil.example',
    '\\\\evil.example',
    'javascript:alert(1)',
    'panel',
    '/panel\nSet-Cookie: x=1',
    '/ingresar',
    '/ingresar?volver=/panel',
    '/auth/confirmar?next=/panel',
    `/${'a'.repeat(400)}`,
    '',
  ])('rejects %j', (value) => {
    expect(safeReturnPath(value)).toBeNull()
  })

  it('rejects anything that is not a string', () => {
    expect(safeReturnPath(null)).toBeNull()
    expect(safeReturnPath(['/panel'])).toBeNull()
    expect(safeReturnPath(42)).toBeNull()
  })
})

describe('signInPath', () => {
  it('without a return path', () => {
    expect(signInPath()).toBe('/ingresar')
    expect(signInPath('https://evil.example')).toBe('/ingresar')
  })

  it('with a return path and an error', () => {
    expect(signInPath('/reclamar/tok')).toBe('/ingresar?volver=%2Freclamar%2Ftok')
    expect(signInPath('/panel', { error: 'enlace' })).toBe('/ingresar?volver=%2Fpanel&error=enlace')
    expect(signInPath(null, { error: 'enlace' })).toBe('/ingresar?error=enlace')
  })
})

describe('signUpPath', () => {
  it('without a return path', () => {
    expect(signUpPath()).toBe('/crear-cuenta')
    expect(signUpPath(null)).toBe('/crear-cuenta')
    expect(signUpPath('//evil.example')).toBe('/crear-cuenta')
  })

  it('keeps a safe return path, so the confirmation email can come back to it', () => {
    expect(signUpPath('/reclamar/tok')).toBe('/crear-cuenta?volver=%2Freclamar%2Ftok')
    expect(signUpPath('/ingresar?volver=/panel')).toBe('/crear-cuenta')
  })
})

describe('postSignInPath', () => {
  it('goes back to the requested internal path', () => {
    expect(postSignInPath({ role: 'driver', hasDriver: false, returnTo: '/reclamar/tok' })).toBe('/reclamar/tok')
  })

  it('redirects by case when there is no return path (spec 6)', () => {
    expect(postSignInPath({ role: 'admin', hasDriver: false, returnTo: null })).toBe('/admin/conductores')
    expect(postSignInPath({ role: 'driver', hasDriver: true, returnTo: null })).toBe('/panel')
    expect(postSignInPath({ role: 'driver', hasDriver: false, returnTo: null })).toBe('/registro')
  })

  it('ignores an external return path', () => {
    expect(postSignInPath({ role: 'driver', hasDriver: true, returnTo: '//evil.example' })).toBe('/panel')
  })
})
