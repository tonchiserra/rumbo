import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AppShell, BRAND_CLASS } from '@/components/app-shell'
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
    <AppShell
      header={
        <>
          <Link href="/panel" className={BRAND_CLASS}>
            {APP_NAME}
            <span className="font-normal text-muted"> · Mi panel</span>
          </Link>
          <form action={signOut}>
            <button type="submit" className="h-11 px-2 text-sm font-semibold text-accent-ink">
              Salir
            </button>
          </form>
        </>
      }
      navigation={<PanelNavigation />}
    >
      <Suspense fallback={null}>
        <OwnStatusNotice />
      </Suspense>
      {children}
    </AppShell>
  )
}

/** Only shows the status; the pages redirect when there is no session or no driver profile. */
async function OwnStatusNotice() {
  const user = await currentUser()
  const driver = user ? await getOwnDriver(user.id) : null
  return driver ? <StatusNotice status={driver.status} visible={driver.visible} /> : null
}
