import { describe, expect, it } from 'vitest'
import { parseStoredRideRequest } from './active-ride-request'

const ID = '60000000-0000-4000-8000-000000000001'

describe('parseStoredRideRequest', () => {
  it('reads a well-formed record', () => {
    expect(parseStoredRideRequest(JSON.stringify({ id: ID, town: 'totoras', expiresAt: '2026-11-30T21:30:00.000Z' }))).toEqual({
      id: ID,
      town: 'totoras',
      expiresAt: '2026-11-30T21:30:00.000Z',
    })
  })

  it.each([
    null,
    '',
    'not json',
    '[]',
    'null',
    JSON.stringify({ id: 'abc', town: 'totoras', expiresAt: '2026-11-30T21:30:00Z' }),
    JSON.stringify({ id: ID, town: '../admin', expiresAt: '2026-11-30T21:30:00Z' }),
    JSON.stringify({ id: ID, town: 'totoras', expiresAt: 'mañana' }),
    JSON.stringify({ id: ID, town: 'totoras' }),
  ])('treats %j as no request', (raw) => {
    expect(parseStoredRideRequest(raw)).toBeNull()
  })
})
