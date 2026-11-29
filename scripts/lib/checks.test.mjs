import { describe, expect, it } from 'vitest'
import { printChecks, readChecks } from './checks.mjs'

const silentLog = () => {
  const lines = []
  return { lines, log: (message) => lines.push(message), error: (message) => lines.push(message) }
}

describe('readChecks', () => {
  it('reads the rows printed by db query -o json', () => {
    const output = [
      { name: 'anon cannot write', ok: true },
      { name: 'rls enabled', ok: false },
    ]
    expect(readChecks(output)).toEqual(output)
  })

  it('fails on an empty or non-array output', () => {
    expect(() => readChecks([])).toThrow(/no rows/)
    expect(() => readChecks({ rows: [] })).toThrow(/no rows/)
  })

  it('fails on a row without a name or a boolean ok', () => {
    expect(() => readChecks([{ name: 'x', ok: 'true' }])).toThrow(/Unexpected check row/)
    expect(() => readChecks([{ ok: true }])).toThrow(/Unexpected check row/)
  })
})

describe('printChecks', () => {
  it('prints every check and returns true when all pass', () => {
    const log = silentLog()
    expect(printChecks([{ name: 'a', ok: true }, { name: 'b', ok: true }], log)).toBe(true)
    expect(log.lines).toEqual(['✓ a', '✓ b', '\n2/2 checks passed.'])
  })

  it('returns false when one fails', () => {
    const log = silentLog()
    expect(printChecks([{ name: 'a', ok: true }, { name: 'b', ok: false }], log)).toBe(false)
    expect(log.lines).toContain('✗ b')
    expect(log.lines.at(-1)).toBe('\n1/2 checks passed.')
  })
})
