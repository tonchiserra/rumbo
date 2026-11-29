import { parsePhoneNumberFromString } from 'libphonenumber-js'

/**
 * Normalizes an Argentine phone number to E.164 (spec 8.6).
 * A number without "15" or "9" does not tell whether it is a mobile, so the form asks.
 * If the number has "15" or "9", it is taken as a mobile even when `mobile` is false.
 */
export function normalizeArPhone(input: string, { mobile }: { mobile: boolean }): string | null {
  const phone = parsePhoneNumberFromString(input, 'AR')
  if (!phone || phone.country !== 'AR' || !phone.isValid()) return null

  let national = phone.nationalNumber
  let isMobile = mobile
  if (national.length === 11 && national.startsWith('9')) {
    national = national.slice(1)
    isMobile = true
  }
  if (national.length !== 10) return null

  const e164 = isMobile ? `+549${national}` : `+54${national}`
  const verified = parsePhoneNumberFromString(e164)
  return verified?.isValid() ? e164 : null
}

export function formatPhone(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164
}

export function isArMobile(e164: string): boolean {
  return e164.startsWith('+549')
}
