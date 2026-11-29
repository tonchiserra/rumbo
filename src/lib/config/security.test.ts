import { describe, expect, it } from 'vitest'
import { buildCsp, securityHeaders } from './security'

describe('buildCsp', () => {
  it('in production allows Supabase over HTTPS and WSS, without unsafe-eval', () => {
    const csp = buildCsp({ supabaseUrl: 'https://abcd.supabase.co', development: false })
    expect(csp).toContain("connect-src 'self' https://abcd.supabase.co wss://abcd.supabase.co")
    expect(csp).toContain("img-src 'self' data: blob: https://abcd.supabase.co")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(csp).toContain("form-action 'self'")
    expect(csp).not.toContain('unsafe-eval')
  })

  it('with a plain-HTTP Supabase URL uses ws:// for Realtime', () => {
    const csp = buildCsp({ supabaseUrl: 'http://127.0.0.1:54321', development: false })
    expect(csp).toContain("connect-src 'self' http://127.0.0.1:54321 ws://127.0.0.1:54321")
  })

  it('in development adds unsafe-eval (React needs it in dev mode)', () => {
    const csp = buildCsp({ supabaseUrl: 'http://127.0.0.1:54321', development: true })
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'")
  })

  it('only lets forms post to the app itself (the email + password sign-in included)', () => {
    const csp = buildCsp({ supabaseUrl: 'https://abcd.supabase.co', development: false })
    expect(csp).toMatch(/(^|; )form-action 'self'(;|$)/)
  })
})

describe('securityHeaders', () => {
  it('includes every required header', () => {
    const keys = securityHeaders({ supabaseUrl: 'https://abcd.supabase.co', development: false }).map((h) => h.key)
    expect(keys).toEqual([
      'Content-Security-Policy',
      'Strict-Transport-Security',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Permissions-Policy',
    ])
  })
})
