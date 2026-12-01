import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { describe, expect, it } from 'vitest'
import { config } from './proxy'

describe('proxy matcher', () => {
  it.each([
    '/panel',
    '/panel/viajes',
    '/admin/conductores',
    '/ingresar',
    '/crear-cuenta',
    '/recuperar',
    '/nueva-contrasena',
    '/registro',
    '/reclamar/abc',
    '/auth/confirmar',
    '/totoras/pedir',
    '/totoras/pedir/60000000-0000-4000-8000-000000000001',
    '/totoras/viajes/publicar',
  ])(
    'runs on %s',
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true)
    },
  )

  it.each([
    '/',
    '/totoras',
    '/totoras/conductores/ana-perez',
    '/totoras/guardias',
    '/totoras/viajes',
    '/totoras/pedirlo',
    '/manifest.webmanifest',
    '/panelito',
    '/icon-192.png',
    '/ingresar-algo',
  ])(
    'never runs on the public %s',
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false)
    },
  )
})
