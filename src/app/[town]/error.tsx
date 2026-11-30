'use client'

import { ErrorState } from '@/components/ui/error-state'

// Never show the raw error (spec, section 11): only a message and the actions.
export default function TownError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorState message="No pudimos cargar esta información. Probá de nuevo en unos segundos." onRetry={retry} exit={{ href: '/', label: 'Volver al inicio' }} />
}
