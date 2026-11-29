import { describe, expect, it } from 'vitest'
import { checkIsolation, extractTapLines, parseTap } from './tap.mjs'

describe('parseTap', () => {
  it('is ok when every test in the plan passes', () => {
    const summary = parseTap(['1..2', 'ok 1 - one', 'ok 2 - two'])
    expect(summary).toEqual({ plan: 2, passed: 2, failed: [], diagnostics: [], ok: true })
  })

  it('collects the failing tests with their number and description', () => {
    const summary = parseTap(['1..2', 'ok 1 - one', 'not ok 2 - two', '# Failed test 2: "two"'])
    expect(summary.ok).toBe(false)
    expect(summary.failed).toEqual([{ number: 2, description: 'two' }])
    expect(summary.diagnostics).toEqual(['# Failed test 2: "two"'])
  })

  it('is not ok if fewer tests ran than planned', () => {
    const summary = parseTap(['1..3', 'ok 1 - one', 'ok 2 - two', '# Looks like you planned 3 tests but ran 2'])
    expect(summary.ok).toBe(false)
    expect(summary.passed).toBe(2)
  })

  it('is not ok if there is no plan', () => {
    expect(parseTap(['ok 1 - one']).ok).toBe(false)
  })

  it('accepts tests without a description', () => {
    expect(parseTap(['1..1', 'ok 1']).ok).toBe(true)
  })

  it('ignores lines that are not TAP', () => {
    expect(parseTap(['1..1', '{"role":"anon"}', 'ok 1 - one']).ok).toBe(true)
  })
})

describe('extractTapLines', () => {
  it('takes the texts of every row of every result and splits the lines', () => {
    const results = [
      { rows: [] },
      { rows: [{ plan: '1..2' }] },
      { rows: [{ is: 'ok 1 - one' }] },
      { rows: [{ set_config: '{"role":"anon"}' }] },
      { rows: [{ results_eq: 'not ok 2 - two\n# Failed test 2' }] },
      { rows: [{ finish: '# Looks like you failed 1 test of 2' }] },
    ]
    expect(extractTapLines(results)).toEqual([
      '1..2',
      'ok 1 - one',
      '{"role":"anon"}',
      'not ok 2 - two',
      '# Failed test 2',
      '# Looks like you failed 1 test of 2',
    ])
  })

  it('accepts a single result (file with a single statement)', () => {
    expect(extractTapLines({ rows: [{ plan: '1..0' }] })).toEqual(['1..0'])
  })

  it('ignores values that are not text', () => {
    expect(extractTapLines([{ rows: [{ n: 3, nothing: null }] }])).toEqual([])
  })
})

describe('checkIsolation', () => {
  it('accepts a file that starts with begin and ends with rollback', () => {
    expect(checkIsolation('begin;\nselect 1;\nrollback;\n')).toBeNull()
  })

  it('ignores comments and uppercase', () => {
    expect(checkIsolation('-- comment\nBEGIN;\nselect 1;\nROLLBACK;')).toBeNull()
  })

  it('rejects a file without begin', () => {
    expect(checkIsolation('select 1;\nrollback;')).toMatch(/begin/)
  })

  it('rejects a file without rollback at the end', () => {
    expect(checkIsolation('begin;\nselect 1;')).toMatch(/rollback/)
  })

  it('rejects a file with commit', () => {
    expect(checkIsolation('begin;\ncommit;\nbegin;\nrollback;')).toMatch(/commit/)
  })
})
