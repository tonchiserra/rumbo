'use client'

import Link from 'next/link'

// Nunca mostrar el error crudo (spec, sección 11): solo un mensaje y las acciones.
export default function ErrorLocalidad({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section role="alert" className="py-10">
      <h1 className="text-xl font-semibold">Algo salió mal</h1>
      <p className="mt-2">No pudimos cargar esta información. Probá de nuevo en unos segundos.</p>
      <div className="mt-4 flex gap-4">
        <button type="button" onClick={() => retry()} className="rounded-lg bg-acento px-4 py-2 text-white">
          Reintentar
        </button>
        <Link href="/" className="px-4 py-2 underline">
          Volver al inicio
        </Link>
      </div>
    </section>
  )
}
