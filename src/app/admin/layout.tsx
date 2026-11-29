import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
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
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-background focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="flex h-14 items-center justify-between gap-2 px-4">
        <p className="font-semibold">
          {APP_NAME}
          <span className="font-normal opacity-70"> · Administración</span>
        </p>
        <div className="flex items-center">
          <Link href={`/${DEFAULT_TOWN}`} className="flex h-11 items-center px-2 text-sm underline">
            Ver el sitio
          </Link>
          {/* Shared with /panel (contract, section 5): ends only this device's session. */}
          <form action={signOut}>
            <button type="submit" className="h-11 px-2 text-sm underline">
              Salir
            </button>
          </form>
        </div>
      </header>
      <main id="contenido" className="flex-1 px-4 pb-28">
        {children}
      </main>
      <Suspense fallback={<AdminNavigation pendingCount={0} />}>
        <NavigationWithPendingCount />
      </Suspense>
    </div>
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
