import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { signOut } from '@/lib/auth/actions'
import { getOwnDriver } from '@/lib/auth/driver'
import { currentUser } from '@/lib/auth/session'
import { APP_NAME } from '@/lib/config/app'
import { PanelNavigation } from './panel-navigation'
import { StatusNotice } from './status-notice'

export const metadata: Metadata = {
  title: { default: 'Mi panel', template: `%s · Mi panel · ${APP_NAME}` },
  robots: { index: false, follow: false },
}

/**
 * The layout does not authorize: layouts do not re-render on navigation (Next guide "Authentication").
 * Each page calls requireDriver() and each Server Action driverForAction().
 */
export default function PanelLayout({ children }: LayoutProps<'/panel'>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-background focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="flex h-14 items-center justify-between gap-2 px-4">
        <Link href="/panel" className="font-semibold">
          {APP_NAME}
          <span className="font-normal opacity-70"> · Mi panel</span>
        </Link>
        <form action={signOut}>
          <button type="submit" className="h-11 px-2 text-sm underline">
            Salir
          </button>
        </form>
      </header>
      <main id="contenido" className="flex-1 px-4 pb-28">
        <Suspense fallback={null}>
          <OwnStatusNotice />
        </Suspense>
        {children}
      </main>
      <PanelNavigation />
    </div>
  )
}

/** Only shows the status; the pages redirect when there is no session or no driver profile. */
async function OwnStatusNotice() {
  const user = await currentUser()
  const driver = user ? await getOwnDriver(user.id) : null
  return driver ? <StatusNotice status={driver.status} visible={driver.visible} /> : null
}
