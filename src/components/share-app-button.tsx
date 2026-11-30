'use client'

import { useState } from 'react'
import { IconTile } from '@/components/ui/icon-tile'
import { ListRowButton } from '@/components/ui/list-row'
import { APP_NAME } from '@/lib/config/app'

type Status = 'idle' | 'copied' | 'failed'

/**
 * "Compartir Rumbo": the phone's share sheet (WhatsApp, etc.) where there is one, otherwise the link
 * is copied. The result is announced politely. Shares the page it is on (`path`), not the whole URL
 * with whatever query it has.
 */
export function ShareAppButton({ path, title, text }: { path: string; title: string; text: string }) {
  const [status, setStatus] = useState<Status>('idle')

  async function share() {
    const url = new URL(path, window.location.origin).toString()
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url })
      } catch {
        // Closing the share sheet rejects too: nothing to say.
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <ListRowButton
        onClick={() => void share()}
        leading={<IconTile icon="share" />}
        title={`Compartir ${APP_NAME}`}
        description="Mandale el enlace a quien lo necesite"
      />
      <p role="status" className="px-1 text-sm text-muted empty:hidden">
        {status === 'copied' ? 'Copiamos el enlace. Pegalo donde quieras.' : status === 'failed' ? 'No pudimos copiar el enlace.' : ''}
      </p>
    </div>
  )
}
