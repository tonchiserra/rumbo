'use client'

import { AuthPage } from '@/components/auth-page'
import { ErrorState } from '@/components/ui/error-state'

// Never show the raw error (spec, section 11): only a message and the actions.
export default function ClaimError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <AuthPage>
      <ErrorState message="No pudimos cargar la invitación. Probá de nuevo en unos segundos." onRetry={retry} />
    </AuthPage>
  )
}
