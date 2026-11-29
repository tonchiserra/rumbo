import { parsePhoneNumberFromString } from 'libphonenumber-js'

/**
 * Normaliza un teléfono argentino a E.164 (spec 8.6).
 * Un número sin "15" ni "9" no permite saber si es celular, por eso se pregunta en el formulario.
 * Si el número trae "15" o "9", se toma como celular aunque `celular` sea false.
 */
export function normalizarTelefonoAR(entrada: string, { celular }: { celular: boolean }): string | null {
  const telefono = parsePhoneNumberFromString(entrada, 'AR')
  if (!telefono || telefono.country !== 'AR' || !telefono.isValid()) return null

  let nacional = telefono.nationalNumber
  let esCelular = celular
  if (nacional.length === 11 && nacional.startsWith('9')) {
    nacional = nacional.slice(1)
    esCelular = true
  }
  if (nacional.length !== 10) return null

  const e164 = esCelular ? `+549${nacional}` : `+54${nacional}`
  const verificado = parsePhoneNumberFromString(e164)
  return verificado?.isValid() ? e164 : null
}

export function formatearTelefono(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164
}

export function esCelularAR(e164: string): boolean {
  return e164.startsWith('+549')
}
