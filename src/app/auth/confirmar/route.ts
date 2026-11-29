import { NextResponse, type NextRequest } from 'next/server'
import { parseConfirmation } from '@/lib/auth/confirm'
import { resolveDestination } from '@/lib/auth/destination'
import { signInPath } from '@/lib/auth/return-path'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * The email links (account confirmation and password recovery) come back here. With `token_hash`
 * (our templates) verifyOtp works on any device; with `code` (Supabase's default templates) the PKCE
 * exchange needs the browser that asked. Both sign the user in: the server client writes the
 * httpOnly session cookies. Then a safe `next`, or by case (spec 6); on failure /ingresar?error=enlace.
 */
export async function GET(request: NextRequest) {
  const confirmation = parseConfirmation(request.nextUrl.searchParams)

  let destination = signInPath(null, { error: 'enlace' })
  if (confirmation) {
    const supabase = await createServerSupabaseClient()
    const { data, error } =
      confirmation.kind === 'token-hash'
        ? await supabase.auth.verifyOtp({ token_hash: confirmation.tokenHash, type: confirmation.type })
        : await supabase.auth.exchangeCodeForSession(
            confirmation.code,
            confirmation.flowId ? { flowId: confirmation.flowId } : undefined,
          )
    if (error || !data.user) {
      // Expected for expired or reused links: never log the token.
      console.warn(`[auth/confirmar] could not use the ${confirmation.kind} link: ${error?.code ?? 'no user'}`)
    } else {
      destination = confirmation.next ?? (await resolveDestination(supabase, data.user.id, null))
    }
  }

  const response = NextResponse.redirect(new URL(destination, request.url))
  // It may carry the session cookies: no CDN may cache it.
  response.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0')
  return response
}
