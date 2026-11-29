import { describe, expect, it } from 'vitest'
import { elegirClavePublicable } from './claves.mjs'

describe('elegirClavePublicable', () => {
  it('devuelve la clave publicable de una lista', () => {
    const datos = [
      { name: 'anon', api_key: 'eyJhbGciOi.legacy', type: 'legacy' },
      { name: 'default', api_key: 'sb_publishable_abc123', type: 'publishable' },
      { name: 'default', api_key: 'sb_secret_••••', type: 'secret' },
    ]
    expect(elegirClavePublicable(datos)).toBe('sb_publishable_abc123')
  })

  it('acepta un objeto con la lista en "keys"', () => {
    expect(elegirClavePublicable({ keys: [{ api_key: 'sb_publishable_xyz' }] })).toBe('sb_publishable_xyz')
  })

  it('falla si no hay clave publicable', () => {
    expect(() => elegirClavePublicable([{ api_key: 'sb_secret_abc' }])).toThrow(/publicable/)
    expect(() => elegirClavePublicable('texto')).toThrow(/publicable/)
  })
})
