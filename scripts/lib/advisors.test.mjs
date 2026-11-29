import { describe, expect, it } from 'vitest'
import { advisorFindings, readAllowlist, reportAdvisors, unexpectedFindings, validateAllowlist } from './advisors.mjs'

const finding = (name, level, schema, object) => ({
  name,
  level,
  metadata: { schema, name: object },
  detail: `${schema}.${object}`,
})

const authFinding = (level = 'WARN') => ({
  name: 'auth_leaked_password_protection',
  level,
  metadata: { entity: 'Auth', type: 'auth' },
  detail: 'Leaked password protection is disabled.',
})

const ALLOWLIST = [
  { lint: 'anon_security_definer_function_executable', object: 'public.public_duty_shifts', reason: 'public endpoint' },
  { lint: 'multiple_permissive_policies', object: 'public.drivers', reason: 'tested RLS matrix' },
  { lint: 'auth_leaked_password_protection', entity: 'Auth', reason: 'Pro plan only' },
]

const silentLog = () => {
  const lines = []
  return { lines, log: (message) => lines.push(message), error: (message) => lines.push(message) }
}

describe('unexpectedFindings', () => {
  it('drops findings that are in the allowlist', () => {
    const results = [finding('anon_security_definer_function_executable', 'WARN', 'public', 'public_duty_shifts')]
    expect(unexpectedFindings(results, ALLOWLIST)).toEqual([])
  })

  it('drops a table-level finding allowlisted by object', () => {
    const results = [finding('multiple_permissive_policies', 'WARN', 'public', 'drivers')]
    expect(unexpectedFindings(results, ALLOWLIST)).toEqual([])
  })

  it('keeps the same lint on an object that is not allowlisted', () => {
    const results = [
      finding('anon_security_definer_function_executable', 'WARN', 'public', 'claim_invitation'),
      finding('multiple_permissive_policies', 'WARN', 'public', 'fares'),
    ]
    expect(unexpectedFindings(results, ALLOWLIST)).toHaveLength(2)
  })

  it('keeps errors even when the lint and object are allowlisted', () => {
    const results = [finding('anon_security_definer_function_executable', 'ERROR', 'public', 'public_duty_shifts')]
    expect(unexpectedFindings(results, ALLOWLIST)).toHaveLength(1)
  })

  it('ignores INFO findings', () => {
    const results = [finding('unindexed_foreign_keys', 'INFO', 'public', 'fares')]
    expect(unexpectedFindings(results, ALLOWLIST)).toEqual([])
  })

  it('drops a project-level finding allowlisted by entity', () => {
    expect(unexpectedFindings([authFinding()], ALLOWLIST)).toEqual([])
  })

  it('does not let an entity entry cover an object finding of the same lint', () => {
    const results = [finding('auth_leaked_password_protection', 'WARN', 'public', 'something')]
    expect(unexpectedFindings(results, ALLOWLIST)).toHaveLength(1)
  })

  it('accepts a missing or empty results list', () => {
    expect(unexpectedFindings(undefined, ALLOWLIST)).toEqual([])
    expect(unexpectedFindings([], [])).toEqual([])
  })
})

describe('validateAllowlist', () => {
  it('returns a valid allowlist as is', () => {
    expect(validateAllowlist(ALLOWLIST)).toBe(ALLOWLIST)
  })

  it('rejects a list that is not an array', () => {
    expect(() => validateAllowlist({ lint: 'x' })).toThrow(/array/)
  })

  it('rejects an entry without a reason', () => {
    expect(() => validateAllowlist([{ lint: 'x', object: 'public.y', reason: ' ' }])).toThrow(/reason/)
  })

  it('rejects an entry without a lint', () => {
    expect(() => validateAllowlist([{ object: 'public.y', reason: 'why' }])).toThrow(/lint/)
  })

  it('rejects the old "function" key', () => {
    expect(() => validateAllowlist([{ lint: 'x', function: 'public.y', reason: 'why' }])).toThrow(/object/)
  })

  it('rejects an entry without a target or with both targets', () => {
    expect(() => validateAllowlist([{ lint: 'x', reason: 'why' }])).toThrow(/object/)
    expect(() => validateAllowlist([{ lint: 'x', object: 'public.y', entity: 'Auth', reason: 'why' }])).toThrow(
      /exactly one/,
    )
  })

  it('rejects an object without its schema', () => {
    expect(() => validateAllowlist([{ lint: 'x', object: 'drivers', reason: 'why' }])).toThrow(/schema\.name/)
  })

  it('rejects duplicates', () => {
    expect(() => validateAllowlist([ALLOWLIST[0], ALLOWLIST[0]])).toThrow(/duplicate/)
  })
})

describe('readAllowlist', () => {
  it('reads and validates supabase/advisors-allowlist.json', () => {
    const allowlist = readAllowlist()
    expect(allowlist.length).toBeGreaterThan(0)
    expect(allowlist.every((entry) => entry.reason.length >= 20)).toBe(true)
  })
})

describe('advisorFindings', () => {
  it('accepts the plain array and the { results } wrapper', () => {
    const list = [finding('x', 'INFO', 'public', 'y')]
    expect(advisorFindings(list)).toBe(list)
    expect(advisorFindings({ results: list })).toBe(list)
    expect(advisorFindings({})).toEqual([])
  })
})

describe('reportAdvisors', () => {
  it('returns true and counts by level when nothing blocks', () => {
    const log = silentLog()
    const ok = reportAdvisors([finding('multiple_permissive_policies', 'WARN', 'public', 'drivers')], ALLOWLIST, log)
    expect(ok).toBe(true)
    expect(log.lines[0]).toBe('Advisors: {"WARN":1} (1 accepted or informational).')
    expect(log.lines).toContain('No unexpected WARN or ERROR findings.')
  })

  it('returns false and lists each blocking finding', () => {
    const log = silentLog()
    const ok = reportAdvisors([finding('rls_disabled_in_public', 'ERROR', 'public', 'towns')], ALLOWLIST, log)
    expect(ok).toBe(false)
    expect(log.lines).toContain('✗ [ERROR] rls_disabled_in_public: public.towns')
  })
})
