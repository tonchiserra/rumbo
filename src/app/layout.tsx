import type { Metadata, Viewport } from 'next'
import { Inter, Rubik } from 'next/font/google'
import { Suspense } from 'react'
import { ActiveRideRequest } from '@/components/active-ride-request'
import { ThemeWatcher } from '@/components/theme-watcher'
import { DARK_QUERY, THEME_COLORS, THEME_SCRIPT } from '@/lib/browser/theme'
import { APP_NAME } from '@/lib/config/app'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const rubik = Rubik({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-rubik', display: 'swap' })

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: 'Remises, guardias y viajes compartidos de tu pueblo.',
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // One per scheme, for the default "Automático"; a forced theme rewrites both (src/lib/browser/theme.ts).
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: THEME_COLORS.light },
    { media: DARK_QUERY, color: THEME_COLORS.dark },
  ],
}

/**
 * The theme script runs while <head> is parsed, before the first paint, so a dark preference never
 * flashes light. It changes <html> before React hydrates: hence `suppressHydrationWarning` there.
 * ThemeWatcher and ActiveRideRequest read the pathname, which suspends on routes with params unknown
 * at build time.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${inter.variable} ${rubik.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Suspense fallback={null}>
          <ThemeWatcher />
        </Suspense>
        {/* Every screen: the ride request this device is waiting on (spec "Ride requests"). */}
        <Suspense fallback={null}>
          <ActiveRideRequest />
        </Suspense>
      </body>
    </html>
  )
}
