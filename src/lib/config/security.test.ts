import { describe, expect, it } from 'vitest'
import { cabecerasSeguridad, construirCsp } from './seguridad'

describe('construirCsp', () => {
  it('en producción permite Supabase por HTTPS y WSS, sin unsafe-eval', () => {
    const csp = construirCsp({ supabaseUrl: 'https://abcd.supabase.co', desarrollo: false })
    expect(csp).toContain("connect-src 'self' https://abcd.supabase.co wss://abcd.supabase.co")
    expect(csp).toContain("img-src 'self' data: blob: https://abcd.supabase.co")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(csp).toContain("form-action 'self'")
    expect(csp).not.toContain('unsafe-eval')
  })

  it('con Supabase local usa ws:// para Realtime', () => {
    const csp = construirCsp({ supabaseUrl: 'http://127.0.0.1:54321', desarrollo: false })
    expect(csp).toContain("connect-src 'self' http://127.0.0.1:54321 ws://127.0.0.1:54321")
  })

  it('en desarrollo agrega unsafe-eval (lo necesita React en modo dev)', () => {
    const csp = construirCsp({ supabaseUrl: 'http://127.0.0.1:54321', desarrollo: true })
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'")
  })
})

describe('cabecerasSeguridad', () => {
  it('incluye todas las cabeceras requeridas', () => {
    const claves = cabecerasSeguridad({ supabaseUrl: 'https://abcd.supabase.co', desarrollo: false }).map((c) => c.key)
    expect(claves).toEqual([
      'Content-Security-Policy',
      'Strict-Transport-Security',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Permissions-Policy',
    ])
  })
})
