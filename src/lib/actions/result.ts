import type { ZodError } from 'zod'

export type ErrorCode = 'unauthenticated' | 'forbidden' | 'invalid' | 'not-found' | 'conflict' | 'rate-limited' | 'internal'

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ErrorCode; message: string; fields?: Record<string, string> } }

/** Default user-facing message for each code (spec 11: never the raw error). */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  unauthenticated: 'Tu sesión venció. Volvé a ingresar.',
  forbidden: 'No tenés permiso para hacer este cambio.',
  invalid: 'Revisá los datos marcados.',
  'not-found': 'No encontramos lo que querías cambiar. Recargá la página.',
  conflict: 'Ese dato ya está cargado.',
  'rate-limited': 'Hiciste demasiados intentos. Esperá un rato y probá de nuevo.',
  internal: 'No pudimos guardar los cambios. Probá de nuevo en unos segundos.',
}

const POSTGRES_CODES: Record<string, ErrorCode> = {
  '42501': 'forbidden',
  '23505': 'conflict',
  '23514': 'invalid',
  '22023': 'invalid',
  '54000': 'rate-limited',
}

export function success<T>(data: T): ActionResult<T> {
  return { ok: true, data }
}

export function failure(code: ErrorCode, message: string, fields?: Record<string, string>): ActionResult<never> {
  return { ok: false, error: fields ? { code, message, fields } : { code, message } }
}

/** Maps a Postgres/PostgREST error to a Spanish message. Unexpected errors are logged (Vercel logs), never shown. */
export function failureFromPostgres(error: { code?: string; message: string }): ActionResult<never> {
  const code = (error.code ? POSTGRES_CODES[error.code] : undefined) ?? 'internal'
  if (code === 'internal') console.error(`[action] unexpected database error ${error.code ?? 'without code'}: ${error.message}`)
  return failure(code, ERROR_MESSAGES[code])
}

/** First message of each top-level field. The keys are the form field names. */
export function fieldErrors(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (key === undefined) continue
    fields[String(key)] ??= issue.message
  }
  return fields
}

export function failureFromZod(error: ZodError): ActionResult<never> {
  return failure('invalid', ERROR_MESSAGES.invalid, fieldErrors(error))
}

/** Narrows the union returned by the action helpers ("a context or the failure to return"). */
export function isFailure<T extends object>(value: T | ActionResult<never>): value is ActionResult<never> {
  return 'ok' in value
}
