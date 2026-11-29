import type { Role } from './session'

/** User-visible routes of the auth flow and where it sends each case (spec 6). */
export const SIGN_IN_PATH = '/ingresar'
export const SIGN_UP_PATH = '/crear-cuenta'
export const PASSWORD_RESET_PATH = '/recuperar'
export const NEW_PASSWORD_PATH = '/nueva-contrasena'
export const REGISTRATION_PATH = '/registro'
export const PANEL_PATH = '/panel'
export const ADMIN_HOME_PATH = '/admin/conductores'

/** `?error=` values that /ingresar explains: `enlace` is an email link that did not work. */
export type SignInError = 'enlace'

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
 * The sign-in page and the /auth/ route handlers are rejected too, so a return path never loops.
 */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_LENGTH) return null
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\') || hasControlCharacters(value)) return null
  const url = new URL(value, BASE)
  if (url.origin !== BASE) return null
  if (url.pathname === SIGN_IN_PATH || url.pathname.startsWith('/auth/')) return null
  return `${url.pathname}${url.search}${url.hash}`
}

function withQuery(path: string, params: URLSearchParams): string {
  const query = params.toString()
  return query ? `${path}?${query}` : path
}

/** "/ingresar", "/ingresar?volver=%2Fpanel" or "/ingresar?error=enlace". */
export function signInPath(returnTo?: string | null, options: { error?: SignInError } = {}): string {
  const params = new URLSearchParams()
  const safe = safeReturnPath(returnTo)
  if (safe) params.set('volver', safe)
  if (options.error) params.set('error', options.error)
  return withQuery(SIGN_IN_PATH, params)
}

/**
 * "/crear-cuenta" or "/crear-cuenta?volver=%2Freclamar%2F…". The return path rides along to the
 * confirmation email link, so a new account comes back to it after confirming (signUpWithEmail).
 */
export function signUpPath(returnTo?: string | null): string {
  const params = new URLSearchParams()
  const safe = safeReturnPath(returnTo)
  if (safe) params.set('volver', safe)
  return withQuery(SIGN_UP_PATH, params)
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
  if (role === 'admin') return ADMIN_HOME_PATH
  return hasDriver ? PANEL_PATH : REGISTRATION_PATH
}
