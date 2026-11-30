import { describe, expect, it } from 'vitest'
import { readCarpoolForm } from './carpool'

const TZ = 'America/Argentina/Buenos_Aires'
const NOW = new Date('2026-11-30T15:00:00Z') // 12:00 in Argentina
const CONTEXT = { timeZone: TZ, now: NOW, allowedDates: ['2026-11-30', '2026-12-01'] }

function form(overrides: Record<string, string | null> = {}): FormData {
  const values: Record<string, string | null> = {
    origin: 'Totoras',
    destination: 'Rosario',
    date: '2026-12-01',
    time: '08:30',
    totalSeats: '3',
    contribution: '6.000',
    meetingPoint: '',
    notes: '',
    contactName: 'Laura Méndez',
    contactPhone: '3476 15 000301',
    consent: 'on',
    ...overrides,
  }
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) if (value !== null) data.set(key, value)
  return data
}

describe('readCarpoolForm', () => {
  it('builds the trip with the departure instant and the contact in E.164', () => {
    const result = readCarpoolForm(form(), CONTEXT)
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      origin: 'Totoras',
      destination: 'Rosario',
      departsAt: '2026-12-01T11:30:00.000Z',
      totalSeats: 3,
      contribution: 6000,
      meetingPoint: null,
      notes: null,
      contactName: 'Laura Méndez',
      contactPhone: '+5493476000301',
    })
  })

  it('leaves the contribution "a convenir" when it is empty', () => {
    expect(readCarpoolForm(form({ contribution: '' }), CONTEXT).data?.contribution).toBeNull()
  })

  it('requires consent to show the name and WhatsApp', () => {
    const result = readCarpoolForm(form({ consent: null }), CONTEXT)
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.path).toEqual(['consent'])
  })

  it('rejects an invalid WhatsApp, a past departure and a date outside the window', () => {
    expect(readCarpoolForm(form({ contactPhone: '123' }), CONTEXT).success).toBe(false)
    expect(readCarpoolForm(form({ date: '2026-11-30', time: '11:00' }), CONTEXT).error?.issues[0]?.path).toEqual(['time'])
    expect(readCarpoolForm(form({ date: '2027-01-15' }), CONTEXT).error?.issues[0]?.path).toEqual(['date'])
  })

  it('caps seats and the contribution like the database', () => {
    expect(readCarpoolForm(form({ totalSeats: '9' }), CONTEXT).success).toBe(false)
    expect(readCarpoolForm(form({ contribution: '250.000' }), CONTEXT).success).toBe(false)
  })
})
