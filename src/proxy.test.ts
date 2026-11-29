import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { describe, expect, it } from 'vitest'
import { config } from './proxy'

describe('proxy matcher', () => {
  it.each(['/panel', '/panel/viajes', '/admin/conductores', '/ingresar', '/registro', '/reclamar/abc', '/auth/callback'])(
    'runs on %s',
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true)
    },
  )

  it.each(['/', '/totoras', '/totoras/conductores/ana-perez', '/totoras/guardias', '/manifest.webmanifest', '/panelito', '/icon-192.png'])(
    'never runs on the public %s',
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false)
    },
  )
})
