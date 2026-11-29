import type { Metadata, Viewport } from 'next'
import { COLOR_TEMA, NOMBRE_APP } from '@/lib/config/app'
import './globals.css'

export const metadata: Metadata = {
  title: { default: NOMBRE_APP, template: `%s · ${NOMBRE_APP}` },
  description: 'Remises, guardias y viajes compartidos de tu pueblo.',
  applicationName: NOMBRE_APP,
  appleWebApp: { capable: true, title: NOMBRE_APP, statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: COLOR_TEMA,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  )
}
