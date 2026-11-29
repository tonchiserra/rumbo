'use client'

import Link from 'next/link'
import { NOMBRE_APP } from '@/lib/config/app'

// Reemplaza al layout raíz: lleva su propio <html> y <body>, y no carga los estilos globales.
export default function ErrorGlobal({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-AR">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0 }}>
        <title>{`Error · ${NOMBRE_APP}`}</title>
        <main style={{ maxWidth: '28rem', margin: '0 auto', padding: '2.5rem 1.5rem' }}>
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
