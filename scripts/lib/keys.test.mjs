import { describe, expect, it } from 'vitest'
import { pickPublishableKey } from './keys.mjs'

describe('pickPublishableKey', () => {
  it('returns the publishable key from a list', () => {
    const data = [
      { name: 'anon', api_key: 'eyJhbGciOi.legacy', type: 'legacy' },
      { name: 'default', api_key: 'sb_publishable_abc123', type: 'publishable' },
      { name: 'default', api_key: 'sb_secret_••••', type: 'secret' },
    ]
    expect(pickPublishableKey(data)).toBe('sb_publishable_abc123')
  })

  it('accepts an object with the list in "keys"', () => {
    expect(pickPublishableKey({ keys: [{ api_key: 'sb_publishable_xyz' }] })).toBe('sb_publishable_xyz')
  })

  it('fails if there is no publishable key', () => {
    expect(() => pickPublishableKey([{ api_key: 'sb_secret_abc' }])).toThrow(/publishable/)
    expect(() => pickPublishableKey('text')).toThrow(/publishable/)
  })
})
