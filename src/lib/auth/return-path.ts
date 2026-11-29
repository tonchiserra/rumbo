import type { Role } from './session'

export const SIGN_IN_PATH = '/ingresar'

/** httpOnly cookie that carries the return path through the OAuth round trip (the redirect URL stays fixed). */
export const RETURN_TO_COOKIE = 'rumbo-return-to'
export const RETURN_TO_COOKIE_PATH = '/auth/callback'

const MAX_LENGTH = 300
const BASE = 'https://rumbo.invalid'

function hasControlCharacters(text: string): boolean {
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

/**
 * Only internal paths ("/panel", "/reclamar/…"): anything else is null (contract, section 5).
 * The sign-in page and the OAuth callback are rejected too, so a return path never loops.
 */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_LENGTH) return null
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\') || hasControlCharacters(value)) return null
  const url = new URL(value, BASE)
  if (url.origin !== BASE) return null
  if (url.pathname === SIGN_IN_PATH || url.pathname.startsWith('/auth/')) return null
  return `${url.pathname}${url.search}${url.hash}`
}

/** "/ingresar", "/ingresar?volver=%2Fpanel" or "/ingresar?volver=…&error=1". */
export function signInPath(returnTo?: string | null, options: { failed?: boolean } = {}): string {
  const params = new URLSearchParams()
  const safe = safeReturnPath(returnTo)
  if (safe) params.set('volver', safe)
  if (options.failed) params.set('error', '1')
  const query = params.toString()
  return query ? `${SIGN_IN_PATH}?${query}` : SIGN_IN_PATH
}

/** After sign-in (spec 6): the requested internal path, or admin → /admin/conductores, driver → /panel, the rest → /registro. */
export function postSignInPath({
  role,
  hasDriver,
  returnTo,
}: {
  role: Role
  hasDriver: boolean
  returnTo: string | null
}): string {
  const safe = safeReturnPath(returnTo)
  if (safe) return safe
  if (role === 'admin') return '/admin/conductores'
  return hasDriver ? '/panel' : '/registro'
}
