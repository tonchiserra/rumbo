import type { Metadata, Viewport } from 'next'
import { NOMBRE_APP } from '@/lib/config/app'
import './globals.css'

export const metadata: Metadata = {
  title: { default: NOMBRE_APP, template: `%s · ${NOMBRE_APP}` },
  description: 'Remises, guardias y viajes compartidos de tu pueblo.',
  applicationName: NOMBRE_APP,
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  )
}
