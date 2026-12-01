import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { publicEnv } from '@/lib/env'
import { SESSION_COOKIE_OPTIONS } from '@/lib/supabase/cookies'

/**
 * Only refreshes the session (spec 5): when the access token expired, getClaims() refreshes it and
 * setAll writes the new cookies to the request (for the render) and to the response (for the browser).
 * It authorizes nothing: every protected page and Server Action checks again.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const env = publicEnv()
  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
        // Cache-Control: private, no-store… so no CDN caches a response that carries a session.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
      },
    },
  })

  // Nothing between creating the client and this call (it is what refreshes the token).
  await supabase.auth.getClaims()
  return response
}

// Narrow on purpose: public pages never read cookies and stay cacheable.
export const config = {
  matcher: [
    '/panel/:path*',
    '/admin/:path*',
    '/ingresar',
    '/crear-cuenta',
    '/recuperar',
    '/nueva-contrasena',
    '/registro',
    '/reclamar/:path*',
    '/auth/:path*',
    // Signed-in pages inside a town: ride requests (refreshed live) and publishing a carpool.
    '/:town/pedir/:path*',
    '/:town/viajes/publicar',
  ],
}
