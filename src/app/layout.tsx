import type { Metadata, Viewport } from 'next'
import { Inter, Rubik } from 'next/font/google'
import { APP_NAME, THEME_COLOR } from '@/lib/config/app'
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
  themeColor: THEME_COLOR,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${inter.variable} ${rubik.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
