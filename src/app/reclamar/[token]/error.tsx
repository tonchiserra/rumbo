'use client'

import { AuthPage } from '@/components/auth-page'

// Never show the raw error (spec, section 11): only a message and the retry.
export default function ClaimError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <AuthPage>
      <section role="alert" className="py-10">
        <h1 className="text-xl font-semibold">Algo salió mal</h1>
        <p className="mt-2">No pudimos cargar la invitación. Probá de nuevo en unos segundos.</p>
        <button type="button" onClick={() => retry()} className="mt-4 h-11 rounded-lg bg-accent px-4 text-white">
          Reintentar
        </button>
      </section>
    </AuthPage>
  )
}
