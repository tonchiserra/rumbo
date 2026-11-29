import { describe, expect, it } from 'vitest'
import { parsePublicEnv } from './env'

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ABCDEFGHIJKLMNOPQRSTUV',
}

describe('parsePublicEnv', () => {
  it('accepts valid variables', () => {
    expect(parsePublicEnv(valid)).toEqual(valid)
  })

  it('fails naming the missing variable', () => {
    expect(() => parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined })).toThrow(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    )
  })

  it('fails if the URL is not valid', () => {
    expect(() => parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: 'not-a-url' })).toThrow('NEXT_PUBLIC_SUPABASE_URL')
  })
})
