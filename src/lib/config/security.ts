export type Header = { key: string; value: string }
export type SecurityOptions = { supabaseUrl: string; development: boolean }

/**
 * Static CSP, compatible with the Next 16 cache (cacheComponents/PPR).
 * Next emits inline scripts, so script-src needs 'unsafe-inline'.
 * A nonce-based CSP would require rendering everything dynamically (see spec, section 12).
 */
export function buildCsp({ supabaseUrl, development }: SecurityOptions): string {
  const supabase = new URL(supabaseUrl)
  const realtimeProtocol = supabase.protocol === 'https:' ? 'wss:' : 'ws:'
  const realtimeOrigin = `${realtimeProtocol}//${supabase.host}`

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'", ...(development ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', supabase.origin],
    'font-src': ["'self'"],
    'connect-src': ["'self'", supabase.origin, realtimeOrigin],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  }

  return Object.entries(directives)
    .map(([directive, values]) => `${directive} ${values.join(' ')}`)
    .join('; ')
}

export function securityHeaders(options: SecurityOptions): Header[] {
  return [
    { key: 'Content-Security-Policy', value: buildCsp(options) },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  ]
}
