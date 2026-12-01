import { describe, expect, it } from 'vitest'
import {
  ACCEPT_FAILURE_MESSAGES,
  ACCEPT_OUTCOMES,
  driverToPassengerMessage,
  isAcceptOutcome,
  minutesLeft,
  passengersText,
  passengerToDriverMessage,
  rideRequestState,
  rideRequestTopic,
  townRideRequestsTopic,
} from './ride-requests'

const NOW = Date.parse('2026-11-30T15:00:00Z')

describe('rideRequestState', () => {
  it('is searching while an open request has not expired', () => {
    expect(rideRequestState({ status: 'open', expiresAt: '2026-11-30T15:00:01Z' }, NOW)).toBe('searching')
  })

  it('is expired once an open request reaches its expiry', () => {
    expect(rideRequestState({ status: 'open', expiresAt: '2026-11-30T15:00:00Z' }, NOW)).toBe('expired')
    expect(rideRequestState({ status: 'open', expiresAt: '2026-11-30T14:00:00Z' }, NOW)).toBe('expired')
  })

  it('keeps accepted and cancelled whatever the time', () => {
    expect(rideRequestState({ status: 'accepted', expiresAt: '2026-11-30T14:00:00Z' }, NOW)).toBe('accepted')
    expect(rideRequestState({ status: 'cancelled', expiresAt: '2026-11-30T16:00:00Z' }, NOW)).toBe('cancelled')
  })
})

describe('minutesLeft', () => {
  it('rounds up and never goes below zero', () => {
    expect(minutesLeft('2026-11-30T15:20:00Z', NOW)).toBe(20)
    expect(minutesLeft('2026-11-30T15:00:30Z', NOW)).toBe(1)
    expect(minutesLeft('2026-11-30T14:59:00Z', NOW)).toBe(0)
  })
})

describe('accept outcomes', () => {
  it('recognizes what accept_ride_request() returns', () => {
    for (const outcome of ACCEPT_OUTCOMES) expect(isAcceptOutcome(outcome)).toBe(true)
    expect(isAcceptOutcome('ok')).toBe(false)
    expect(isAcceptOutcome(null)).toBe(false)
  })

  it('has a Spanish message for every failure', () => {
    for (const outcome of ACCEPT_OUTCOMES) {
      if (outcome !== 'accepted') expect(ACCEPT_FAILURE_MESSAGES[outcome]).toMatch(/\.$/)
    }
  })
})

describe('texts', () => {
  it('counts passengers', () => {
    expect(passengersText(1)).toBe('1 pasajero')
    expect(passengersText(3)).toBe('3 pasajeros')
  })

  it('writes the passenger’s message to the driver with the first name', () => {
    expect(passengerToDriverMessage({ driverName: 'Ana Pérez', origin: 'San Martín 450', destination: 'Hospital', appName: 'Rumbo' })).toBe(
      'Hola Ana, te escribo desde Rumbo por mi pedido de San Martín 450 a Hospital.',
    )
  })

  it('writes the driver’s message to the passenger', () => {
    expect(
      driverToPassengerMessage({
        passengerName: 'Paula Gómez',
        driverName: 'Ana Pérez',
        origin: 'San Martín 450',
        destination: 'Hospital',
        appName: 'Rumbo',
      }),
    ).toBe('Hola Paula, soy Ana, de Rumbo. Tomé tu pedido de San Martín 450 a Hospital. Voy para allá.')
  })
})

describe('topics', () => {
  it('matches the topics of the database trigger', () => {
    expect(townRideRequestsTopic('t1')).toBe('ride-requests:t1')
    expect(rideRequestTopic('r1')).toBe('ride-request:r1')
  })
})
