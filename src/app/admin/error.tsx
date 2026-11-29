'use client'

import Link from 'next/link'

// Never show the raw error (spec 11): only a message and the actions.
export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section role="alert" className="py-10">
      <h1 className="text-xl font-semibold">Algo salió mal</h1>
      <p className="mt-2">No pudimos cargar esta parte de la administración. Probá de nuevo en unos segundos.</p>
      <div className="mt-4 flex gap-4">
        <button type="button" onClick={() => retry()} className="h-11 rounded-lg bg-accent px-4 text-white">
          Reintentar
        </button>
        <Link href="/admin/conductores" className="flex h-11 items-center px-4 underline">
          Ir a Conductores
        </Link>
      </div>
    </section>
  )
}
