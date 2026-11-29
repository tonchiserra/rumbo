export type Cabecera = { key: string; value: string }
export type OpcionesSeguridad = { supabaseUrl: string; desarrollo: boolean }

/**
 * CSP estática, compatible con el caché de Next 16 (cacheComponents/PPR).
 * Next genera scripts inline, por eso hace falta 'unsafe-inline' en script-src.
 * La CSP con nonce exigiría renderizar todo de forma dinámica (ver spec, sección 12).
 */
export function construirCsp({ supabaseUrl, desarrollo }: OpcionesSeguridad): string {
  const supabase = new URL(supabaseUrl)
  const protocoloRealtime = supabase.protocol === 'https:' ? 'wss:' : 'ws:'
  const origenRealtime = `${protocoloRealtime}//${supabase.host}`

  const directivas: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'", ...(desarrollo ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', supabase.origin],
    'font-src': ["'self'"],
    'connect-src': ["'self'", supabase.origin, origenRealtime],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  }

  return Object.entries(directivas)
    .map(([directiva, valores]) => `${directiva} ${valores.join(' ')}`)
    .join('; ')
}

export function cabecerasSeguridad(opciones: OpcionesSeguridad): Cabecera[] {
  return [
    { key: 'Content-Security-Policy', value: construirCsp(opciones) },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  ]
}
