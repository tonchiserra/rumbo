import { describe, expect, it } from 'vitest'
import { requestOrigin } from './origin'

describe('requestOrigin', () => {
  it('uses the Origin header', () => {
    expect(requestOrigin(new Headers({ origin: 'https://rumbo.vercel.app', host: 'other' }))).toBe('https://rumbo.vercel.app')
    expect(requestOrigin(new Headers({ origin: 'http://localhost:3000' }))).toBe('http://localhost:3000')
  })

  it('falls back to the forwarded host and protocol', () => {
    expect(
      requestOrigin(new Headers({ 'x-forwarded-host': 'rumbo-git-x.vercel.app', 'x-forwarded-proto': 'https', host: 'internal' })),
    ).toBe('https://rumbo-git-x.vercel.app')
    expect(requestOrigin(new Headers({ host: 'localhost:3000' }))).toBe('http://localhost:3000')
    expect(requestOrigin(new Headers({ host: 'rumbo.example' }))).toBe('https://rumbo.example')
  })

  it('ignores an opaque or invalid Origin', () => {
    expect(requestOrigin(new Headers({ origin: 'null', host: 'rumbo.example' }))).toBe('https://rumbo.example')
    expect(requestOrigin(new Headers({ origin: 'javascript:x', host: 'rumbo.example' }))).toBe('https://rumbo.example')
  })

  it('without a usable host there is no origin', () => {
    expect(requestOrigin(new Headers())).toBeNull()
    expect(requestOrigin(new Headers({ host: 'evil.example/path' }))).toBeNull()
    expect(requestOrigin(new Headers({ host: 'rumbo.example', 'x-forwarded-proto': 'ftp' }))).toBeNull()
  })
})
