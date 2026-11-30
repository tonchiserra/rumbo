import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AppShell, BRAND_CLASS } from '@/components/app-shell'
import { AdminNavigation } from '@/components/admin/admin-navigation'
import { countPendingDrivers } from '@/lib/admin/drivers'
import { signOut } from '@/lib/auth/actions'
import { currentUser } from '@/lib/auth/session'
import { APP_NAME, DEFAULT_TOWN } from '@/lib/config/app'
import { getTown } from '@/lib/data/towns'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: { default: 'Administración', template: `%s · Administración · ${APP_NAME}` },
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <AppShell
      header={
        <>
          <p className={BRAND_CLASS}>
            {APP_NAME}
            <span className="font-normal text-muted"> · Administración</span>
          </p>
          <div className="flex items-center">
            <Link href={`/${DEFAULT_TOWN}`} className="flex h-11 items-center px-2 text-sm font-semibold text-accent-ink">
              Ver el sitio
            </Link>
            {/* Shared with /panel (contract, section 5): ends only this device's session. */}
            <form action={signOut}>
              <button type="submit" className="h-11 px-2 text-sm font-semibold text-accent-ink">
                Salir
              </button>
            </form>
          </div>
        </>
      }
      navigation={
        <Suspense fallback={<AdminNavigation pendingCount={0} />}>
          <NavigationWithPendingCount />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  )
}

/**
 * The pending signups counter is visible from every admin page (spec 9.4 B). It reads cookies, so it is
 * behind <Suspense>. It does not enforce access (the pages do, with adminContext): it just shows nothing.
 */
async function NavigationWithPendingCount() {
  const user = await currentUser()
  const town = user?.role === 'admin' ? await getTown(DEFAULT_TOWN) : null
  if (!town) return <AdminNavigation pendingCount={0} />
  const pending = await countPendingDrivers(await createServerSupabaseClient(), town.id)
  return <AdminNavigation pendingCount={pending.data ?? 0} />
}
