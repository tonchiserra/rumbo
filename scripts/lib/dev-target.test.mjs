import { describe, expect, it } from 'vitest'
import { readDevTarget } from './dev-target.mjs'

const REF = 'abcdefghijklmnopqrst'
const OTHER_REF = 'zyxwvutsrqponmlkjihg'
const POOLER = `postgresql://postgres.${REF}:secure%40password@aws-1-sa-east-1.pooler.supabase.com:5432/postgres`

describe('readDevTarget', () => {
  it('accepts the session pooler URL of the development project', () => {
    const target = readDevTarget({ SUPABASE_DEV_REF: REF, SUPABASE_DEV_DB_URL: POOLER })
    expect(target.ref).toBe(REF)
    expect(target.password).toBe('secure@password')
    expect(target.connectionString).toBe(POOLER)
  })

  it('accepts the direct connection db.<ref>.supabase.co', () => {
    const direct = `postgresql://postgres:password@db.${REF}.supabase.co:5432/postgres`
    expect(readDevTarget({ SUPABASE_DEV_REF: REF, SUPABASE_DEV_DB_URL: direct }).ref).toBe(REF)
  })

  it('strips the ssl params from the URL so they do not override the certificate check', () => {
    const withSsl = `${POOLER}?sslmode=require&application_name=x`
    const target = readDevTarget({ SUPABASE_DEV_REF: REF, SUPABASE_DEV_DB_URL: withSsl })
    expect(target.connectionString).not.toContain('sslmode')
    expect(target.connectionString).toContain('application_name=x')
  })

  it('fails if the ref is missing or has an invalid format', () => {
    expect(() => readDevTarget({ SUPABASE_DEV_DB_URL: POOLER })).toThrow(/SUPABASE_DEV_REF/)
    expect(() => readDevTarget({ SUPABASE_DEV_REF: 'short', SUPABASE_DEV_DB_URL: POOLER })).toThrow(/SUPABASE_DEV_REF/)
  })

  it('fails if the URL is missing or is not a Postgres URL', () => {
    expect(() => readDevTarget({ SUPABASE_DEV_REF: REF })).toThrow(/SUPABASE_DEV_DB_URL/)
    expect(() => readDevTarget({ SUPABASE_DEV_REF: REF, SUPABASE_DEV_DB_URL: 'https://example.com' })).toThrow(/Postgres/)
    expect(() => readDevTarget({ SUPABASE_DEV_REF: REF, SUPABASE_DEV_DB_URL: 'not a url' })).toThrow(/valid URL/)
  })

  it('fails if the URL points to another project', () => {
    const other = POOLER.replace(REF, OTHER_REF)
    expect(() => readDevTarget({ SUPABASE_DEV_REF: REF, SUPABASE_DEV_DB_URL: other })).toThrow(/does not belong/)
  })

  it('refuses to use the production project', () => {
    expect(() =>
      readDevTarget({
        SUPABASE_DEV_REF: REF,
        SUPABASE_DEV_DB_URL: POOLER,
        SUPABASE_PROD_REF: REF,
      }),
    ).toThrow(/production/)
  })

  it('ignores an empty SUPABASE_PROD_REF', () => {
    expect(readDevTarget({ SUPABASE_DEV_REF: REF, SUPABASE_DEV_DB_URL: POOLER, SUPABASE_PROD_REF: '' }).ref).toBe(REF)
  })

  it('fails if the URL has no password', () => {
    const noPassword = `postgresql://postgres.${REF}@aws-1-sa-east-1.pooler.supabase.com:5432/postgres`
    expect(() => readDevTarget({ SUPABASE_DEV_REF: REF, SUPABASE_DEV_DB_URL: noPassword })).toThrow(/password/)
  })
})
