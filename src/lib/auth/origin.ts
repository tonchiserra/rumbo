type HeaderReader = { get(name: string): string | null }

const HOST = /^[a-z0-9.-]+(:\d{1,5})?$/i

/**
 * Public origin of the request, to build the redirect URL of the email links (`emailRedirectTo`,
 * `redirectTo`). The browser sends `Origin` on every Server Action POST; the forwarded host is the
 * fallback. A forged value is harmless: Supabase only redirects to the URLs in its allow list.
 */
export function requestOrigin(headers: HeaderReader): string | null {
  const origin = headers.get('origin')
  if (origin && origin !== 'null') {
    try {
      const url = new URL(origin)
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin
    } catch {
      // Not a URL: try the host below.
    }
  }
  const host = (headers.get('x-forwarded-host') ?? headers.get('host'))?.split(',')[0]?.trim()
  if (!host || !HOST.test(host)) return null
  const local = host.startsWith('localhost') || host.startsWith('127.0.0.1')
  const protocol = headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ?? (local ? 'http' : 'https')
  return protocol === 'http' || protocol === 'https' ? `${protocol}://${host}` : null
}
