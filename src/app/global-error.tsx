'use client'

import Link from 'next/link'
import { APP_NAME } from '@/lib/config/app'

// Replaces the root layout: it brings its own <html> and <body>, and does not load the global styles.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-AR">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0 }}>
        <title>{`Error · ${APP_NAME}`}</title>
        <main style={{ maxWidth: '28rem', margin: '0 auto', padding: '2.5rem 1.25rem' }}>
          <h1>Algo salió mal</h1>
          <p>No pudimos cargar la aplicación. Probá de nuevo en unos segundos.</p>
          <p style={{ display: 'flex', gap: '1rem' }}>
            <button type="button" onClick={() => retry()}>
              Reintentar
            </button>
            <Link href="/">Volver al inicio</Link>
          </p>
        </main>
      </body>
    </html>
  )
}
