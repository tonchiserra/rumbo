import type { CookieOptionsWithName } from '@supabase/ssr'

/**
 * Session cookies (spec 5): httpOnly, SameSite=Lax and Secure in production.
 * httpOnly means the browser client never sees the session: every authenticated read and write
 * goes through the server (Server Components, Server Actions and the OAuth callback).
 * The proxy and the server client must use the same options.
 */
export const SESSION_COOKIE_OPTIONS: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
}
