import { describe, expect, it } from 'vitest'
import { readProdTarget } from './prod-target.mjs'

const PROD = 'zyxwvutsrqponmlkjihg'
const BASE = {
  GITHUB_ACTIONS: 'true',
  GITHUB_WORKFLOW: 'Production database',
  GITHUB_REF: 'refs/heads/main',
  SUPABASE_PROD_REF: PROD,
  SUPABASE_DEV_REF: 'abcdefghijklmnopqrst',
  SUPABASE_ACCESS_TOKEN: 'sbp_scoped_token_value',
}

describe('readProdTarget', () => {
  it('accepts the production workflow on main', () => {
    expect(readProdTarget(BASE)).toEqual({ ref: PROD })
  })

  it('refuses to run outside GitHub Actions', () => {
    expect(() => readProdTarget({ ...BASE, GITHUB_ACTIONS: undefined })).toThrow(/Production database/)
  })

  it('refuses any other workflow', () => {
    expect(() => readProdTarget({ ...BASE, GITHUB_WORKFLOW: 'CI' })).toThrow(/Production database/)
  })

  it('refuses any ref other than main', () => {
    expect(() => readProdTarget({ ...BASE, GITHUB_REF: 'refs/heads/feature' })).toThrow(/main/)
    expect(() => readProdTarget({ ...BASE, GITHUB_REF: 'refs/pull/3/merge' })).toThrow(/main/)
  })

  it('needs a valid production ref that is not the development one', () => {
    expect(() => readProdTarget({ ...BASE, SUPABASE_PROD_REF: '' })).toThrow(/SUPABASE_PROD_REF/)
    expect(() => readProdTarget({ ...BASE, SUPABASE_PROD_REF: 'short' })).toThrow(/SUPABASE_PROD_REF/)
    expect(() => readProdTarget({ ...BASE, SUPABASE_DEV_REF: PROD })).toThrow(/development/)
  })

  it('needs the scoped access token', () => {
    expect(() => readProdTarget({ ...BASE, SUPABASE_ACCESS_TOKEN: '' })).toThrow(/SUPABASE_ACCESS_TOKEN/)
  })

  it('refuses a database password (the token permissions must apply)', () => {
    expect(() => readProdTarget({ ...BASE, SUPABASE_DB_PASSWORD: 'x' })).toThrow(/password/)
  })
})
