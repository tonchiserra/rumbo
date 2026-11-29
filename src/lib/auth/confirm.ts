import { NEW_PASSWORD_PATH, safeReturnPath } from './return-path'

/** Route handler the email links come back to (internal, so in English). */
export const CONFIRM_PATH = '/auth/confirmar'

/** The email links this app sends: confirm a new account (`email`) or recover the password (`recovery`). */
export type ConfirmationType = 'email' | 'recovery'

/**
 * What /auth/confirmar received:
 * - `token-hash`: our own email templates (supabase/templates/). verifyOtp works on any device.
 * - `code`: Supabase's default templates, which verify on Supabase and come back with a PKCE code.
 *   exchangeCodeForSession needs the code verifier cookie, so only the browser that asked works.
 * `next` is already a safe internal path, or null to redirect by case (spec 6).
 */
export type Confirmation =
  | { kind: 'token-hash'; tokenHash: string; type: ConfirmationType; next: string | null }
  | { kind: 'code'; code: string; flowId: string | null; next: string | null }

// Opaque values: hex hashes (with a "pkce_" prefix), UUIDs. Anything else is not ours.
const OPAQUE = /^[A-Za-z0-9_-]{1,512}$/

/** Where each kind of link goes when `next` is missing or unsafe (null: by case). */
const DEFAULT_NEXT: Record<ConfirmationType, string | null> = {
  email: null,
  recovery: NEW_PASSWORD_PATH,
}

function confirmationType(value: string | null): ConfirmationType | null {
  return value === 'email' || value === 'recovery' ? value : null
}

function opaque(value: string | null): string | null {
  return value !== null && OPAQUE.test(value) ? value : null
}

/** Reads the query of /auth/confirmar. null when the link is not usable (the user goes to /ingresar?error=enlace). */
export function parseConfirmation(params: URLSearchParams): Confirmation | null {
  const next = safeReturnPath(params.get('next'))

  if (params.has('token_hash')) {
    const tokenHash = opaque(params.get('token_hash'))
    const type = confirmationType(params.get('type'))
    if (!tokenHash || !type) return null
    return { kind: 'token-hash', tokenHash, type, next: next ?? DEFAULT_NEXT[type] }
  }

  const code = opaque(params.get('code'))
  if (!code) return null
  return { kind: 'code', code, flowId: opaque(params.get('sb_flow_id')), next }
}

/** `emailRedirectTo` / `redirectTo` for Supabase's default templates: back to /auth/confirmar, then to `next`. */
export function confirmRedirectUrl(origin: string, next: string): string {
  return `${origin}${CONFIRM_PATH}?${new URLSearchParams({ next })}`
}
