import { createServerClient } from '@supabase/ssr'
import { test, type Page } from '@playwright/test'

export type TestUser = 'admin' | 'ana' | 'new'

const EMAILS: Record<TestUser, string> = {
  admin: 'admin@test.local',
  ana: 'ana@test.local',
  new: 'new@test.local',
}

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing ${name} for the E2E sign-in`)
  return value
}

/**
 * Signs in a seeded test user (supabase/seed.sql) with a password, which is enabled only in the
 * development project (spec 9.1), and gives the browser the session cookies exactly as
 * @supabase/ssr encodes them, as if they came from the OAuth callback.
 */
export async function signIn(page: Page, who: TestUser): Promise<void> {
  const cookies: { name: string; value: string }[] = []
  const supabase = createServerClient(required('NEXT_PUBLIC_SUPABASE_URL'), required('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'), {
    cookies: {
      getAll: () => [],
      setAll: (toSet) => {
        for (const { name, value } of toSet) if (value) cookies.push({ name, value })
      },
    },
  })
  const { error } = await supabase.auth.signInWithPassword({ email: EMAILS[who], password: required('E2E_PASSWORD') })
  if (error) throw new Error(`Could not sign in ${EMAILS[who]}: ${error.message}`)
  if (cookies.length === 0) throw new Error('The sign-in did not produce session cookies')

  const url = test.info().project.use.baseURL
  if (!url) throw new Error('playwright.config.ts has no baseURL')
  await page.context().addCookies(cookies.map((cookie) => ({ ...cookie, url, httpOnly: true, sameSite: 'Lax' as const })))
}
