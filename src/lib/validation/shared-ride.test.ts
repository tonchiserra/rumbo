import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { readRideIdForm, readSeatsForm, readSharedRideForm } from './shared-ride'

const AR = 'America/Argentina/Buenos_Aires'
const NOW = new Date('2026-11-29T15:00:00Z') // 12:00 in Argentina
const ALLOWED = ['2026-11-29', '2026-11-30', '2026-12-01']
const CONTEXT = { timeZone: AR, now: NOW, allowedDates: ALLOWED }

function form(values: Record<string, string | string[]>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(name, item)
  }
  return data
}

const VALID = {
  origin: 'Totoras',
  destination: 'Rosario',
  time: '07:00',
  dates: ['2026-12-01', '2026-11-30'],
  totalSeats: '4',
  price: '12.000',
  meetingPoint: 'Plaza San Martín',
  notes: '',
}

describe('readSharedRideForm', () => {
  it('creates one ride per date, sorted, at the local time of the town', () => {
    const result = readSharedRideForm(form(VALID), CONTEXT)
    expect(result.data).toEqual([
      {
        origin: 'Totoras',
        destination: 'Rosario',
        departsAt: '2026-11-30T10:00:00.000Z',
        totalSeats: 4,
        pricePerPerson: 12000,
        meetingPoint: 'Plaza San Martín',
        notes: null,
      },
      expect.objectContaining({ departsAt: '2026-12-01T10:00:00.000Z' }),
    ])
  })

  it('ignores a repeated date', () => {
    const result = readSharedRideForm(form({ ...VALID, dates: ['2026-11-30', '2026-11-30'] }), CONTEXT)
    expect(result.data).toHaveLength(1)
  })

  it('accepts a time with seconds', () => {
    const result = readSharedRideForm(form({ ...VALID, dates: ['2026-11-30'], time: '07:00:00' }), CONTEXT)
    expect(result.data?.[0]?.departsAt).toBe('2026-11-30T10:00:00.000Z')
  })

  it('rejects a departure that already passed', () => {
    const result = readSharedRideForm(form({ ...VALID, dates: ['2026-11-29'], time: '11:59' }), CONTEXT)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({ time: 'Esa salida ya pasó. Cambiá la hora o sacá la fecha de hoy.' })
  })

  it('accepts later today', () => {
    expect(readSharedRideForm(form({ ...VALID, dates: ['2026-11-29'], time: '18:30' }), CONTEXT).success).toBe(true)
  })

  it('rejects a date outside the offered ones', () => {
    const result = readSharedRideForm(form({ ...VALID, dates: ['2027-01-15'] }), CONTEXT)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({ dates: 'Elegí fechas de las próximas dos semanas.' })
  })

  it('reports the invalid fields together', () => {
    const result = readSharedRideForm(form({ ...VALID, destination: '', dates: [], totalSeats: '0', price: 'gratis' }), CONTEXT)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(['dates', 'destination', 'price', 'totalSeats'])
  })

  it('keeps the texts within the database limits', () => {
    const result = readSharedRideForm(
      form({ ...VALID, origin: 'x'.repeat(81), meetingPoint: 'x'.repeat(121), notes: 'x'.repeat(301), totalSeats: '21' }),
      CONTEXT,
    )
    expect(result.success).toBe(false)
    if (result.success) return
    expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(['meetingPoint', 'notes', 'origin', 'totalSeats'])
  })
})

describe('seat and ride id forms', () => {
  const id = '60000000-0000-4000-8000-000000000001'

  it('reads the new number of available seats', () => {
    expect(readSeatsForm(form({ rideId: id, availableSeats: '0' })).data).toEqual({ rideId: id, availableSeats: 0 })
    expect(readSeatsForm(form({ rideId: id, availableSeats: '-1' })).success).toBe(false)
    expect(readSeatsForm(form({ rideId: 'x', availableSeats: '2' })).success).toBe(false)
  })

  it('reads the ride id', () => {
    expect(readRideIdForm(form({ rideId: id })).data).toEqual({ rideId: id })
    expect(readRideIdForm(form({})).success).toBe(false)
  })
})
