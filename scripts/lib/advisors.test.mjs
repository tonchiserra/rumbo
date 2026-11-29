import { describe, expect, it } from 'vitest'
import { unexpectedFindings } from './advisors.mjs'

const finding = (name, level, schema, fn) => ({ name, level, metadata: { schema, name: fn }, detail: `${schema}.${fn}` })

const ALLOWLIST = [
  { lint: 'anon_security_definer_function_executable', function: 'public.public_duty_shifts', reason: 'public endpoint' },
]

describe('unexpectedFindings', () => {
  it('drops findings that are in the allowlist', () => {
    const results = [finding('anon_security_definer_function_executable', 'WARN', 'public', 'public_duty_shifts')]
    expect(unexpectedFindings(results, ALLOWLIST)).toEqual([])
  })

  it('keeps the same lint on a function that is not allowlisted', () => {
    const results = [finding('anon_security_definer_function_executable', 'WARN', 'public', 'claim_invitation')]
    expect(unexpectedFindings(results, ALLOWLIST)).toHaveLength(1)
  })

  it('keeps errors even when the lint and function are allowlisted', () => {
    const results = [finding('anon_security_definer_function_executable', 'ERROR', 'public', 'public_duty_shifts')]
    expect(unexpectedFindings(results, ALLOWLIST)).toHaveLength(1)
  })

  it('ignores INFO findings', () => {
    const results = [finding('unindexed_foreign_keys', 'INFO', 'public', 'fares')]
    expect(unexpectedFindings(results, ALLOWLIST)).toEqual([])
  })

  it('drops a project-level finding allowlisted by entity', () => {
    const results = [{ name: 'auth_leaked_password_protection', level: 'WARN', metadata: { entity: 'Auth', type: 'auth' } }]
    const allowlist = [{ lint: 'auth_leaked_password_protection', entity: 'Auth', reason: 'Pro plan only' }]
    expect(unexpectedFindings(results, allowlist)).toEqual([])
  })

  it('does not let an entity entry cover a function finding of the same lint', () => {
    const results = [finding('auth_leaked_password_protection', 'WARN', 'public', 'something')]
    const allowlist = [{ lint: 'auth_leaked_password_protection', entity: 'Auth', reason: 'Pro plan only' }]
    expect(unexpectedFindings(results, allowlist)).toHaveLength(1)
  })

  it('accepts a missing or empty results list', () => {
    expect(unexpectedFindings(undefined, ALLOWLIST)).toEqual([])
    expect(unexpectedFindings([], [])).toEqual([])
  })
})
