'use client'

import { useState, useSyncExternalStore } from 'react'
import { Icon } from '@/components/icon'
import { Button } from '@/components/ui/button'
import {
  enableNotifications,
  notificationSupport,
  subscribeToNotificationSupport,
  type NotificationSupport,
} from '@/lib/browser/notifications'

/**
 * Turns on system notifications for ride requests: a button that asks the browser on a tap, then a
 * short line that says they are on (or how to unblock them). Nothing on the server render or where
 * the browser has no notifications: the page shows every change anyway.
 */
export function NotificationToggle({ label, enabled }: { label: string; enabled: string }) {
  const support = useSyncExternalStore<NotificationSupport | null>(subscribeToNotificationSupport, notificationSupport, () => null)
  const [asking, setAsking] = useState(false)

  if (support === null || support === 'unsupported') return null
  if (support === 'granted') {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-green-800 dark:text-green-400">
        <Icon name="circleCheck" className="size-5" />
        {enabled}
      </p>
    )
  }
  if (support === 'denied') {
    return <p className="text-sm text-muted">Los avisos están bloqueados. Activalos para este sitio en los ajustes del navegador.</p>
  }
  return (
    <Button
      variant="soft"
      size="sm"
      icon="bell"
      loading={asking}
      onClick={async () => {
        setAsking(true)
        await enableNotifications()
        setAsking(false)
      }}
      className="self-start"
    >
      {label}
    </Button>
  )
}
