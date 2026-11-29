import { describe, expect, it } from 'vitest'
import { fieldErrors } from '@/lib/actions/result'
import { isInvitationToken, readClaimForm } from './claim'

const TOKEN = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJ0123-_6'

function form(values: Record<string, string>): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries(values)) data.append(name, value)
  return data
}

describe('isInvitationToken', () => {
  it('has 43 base64url characters', () => {
    expect(TOKEN).toHaveLength(43)
    expect(isInvitationToken(TOKEN)).toBe(true)
    expect(isInvitationToken(`${TOKEN}=`)).toBe(false)
    expect(isInvitationToken(`${TOKEN.slice(0, 42)}+`)).toBe(false)
    expect(isInvitationToken('short')).toBe(false)
    expect(isInvitationToken(undefined)).toBe(false)
  })
})

describe('readClaimForm', () => {
  it('needs the token and the consent', () => {
    expect(readClaimForm(form({ token: TOKEN, consent: 'on' })).data).toEqual({ token: TOKEN, consent: true })
    const result = readClaimForm(form({ token: TOKEN }))
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({ consent: 'Para tomar tu perfil tenés que aceptar que se publiquen tus datos.' })
  })

  it('rejects a cut token', () => {
    expect(readClaimForm(form({ token: TOKEN.slice(0, 20), consent: 'on' })).success).toBe(false)
  })
})
