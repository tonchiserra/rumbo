import { describe, expect, it } from 'vitest'
import { parseFixtureArgs } from './fixtures.mjs'

describe('parseFixtureArgs', () => {
  it('reads the three commands', () => {
    expect(parseFixtureArgs(['reset-user', 'new@test.local'])).toEqual({ name: 'reset-user', email: 'new@test.local' })
    expect(parseFixtureArgs(['clear-ride-requests', 'new@test.local'])).toEqual({ name: 'clear-ride-requests', email: 'new@test.local' })
    expect(parseFixtureArgs(['invite', 'julian-rios'])).toEqual({ name: 'invite', slug: 'julian-rios' })
  })

  it.each([
    [['reset-user', 'someone@gmail.com']],
    [['reset-user']],
    [['clear-ride-requests', 'someone@gmail.com']],
    [['invite', "x'; drop table drivers"]],
    [['delete', 'julian-rios']],
    [[]],
  ])('rejects %j', (args) => {
    expect(() => parseFixtureArgs(args)).toThrow('Usage')
  })
})
