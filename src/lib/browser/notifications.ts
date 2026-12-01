/**
 * System notifications for ride requests (spec "Ride requests"): a driver hears about a new request
 * and a passenger hears that a driver accepted theirs, also with Rumbo in the background. They are
 * shown by a notification-only service worker (public/sw.js): Chrome on Android does not allow
 * `new Notification()`. The page itself shows the change too, so notifications are an extra.
 *
 * There is no Web Push yet: the notification comes from the open page (or the installed app while it
 * is alive in the background), not from a server, so a fully closed app does not get it.
 */
export type NotificationSupport = 'unsupported' | NotificationPermission

const SERVICE_WORKER_URL = '/sw.js'
/** Fired on this tab after the permission prompt, so every toggle on the page updates. */
const CHANGE_EVENT = 'rumbo-notifications-change'

export function notificationSupport(): NotificationSupport {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

/** For useSyncExternalStore: the prompt on this tab, or a change in the browser's site settings. */
export function subscribeToNotificationSupport(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange)
  let status: PermissionStatus | null = null
  let disposed = false
  navigator.permissions
    ?.query({ name: 'notifications' })
    .then((result) => {
      if (disposed) return
      status = result
      status.addEventListener('change', onChange)
    })
    .catch(() => {})
  return () => {
    disposed = true
    window.removeEventListener(CHANGE_EVENT, onChange)
    status?.removeEventListener('change', onChange)
  }
}

async function serviceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  try {
    return (await navigator.serviceWorker.getRegistration('/')) ?? (await navigator.serviceWorker.register(SERVICE_WORKER_URL, { scope: '/' }))
  } catch {
    return null
  }
}

/** Asks for permission (call it from a tap: browsers ignore prompts that are not) and installs the service worker. */
export async function enableNotifications(): Promise<NotificationSupport> {
  if (notificationSupport() === 'unsupported') return 'unsupported'
  const permission = await Notification.requestPermission()
  if (permission === 'granted') await serviceWorker()
  window.dispatchEvent(new Event(CHANGE_EVENT))
  return permission
}

export type AppNotification = {
  title: string
  body: string
  /** The page a tap on the notification opens (same origin). */
  url: string
  /** Notifications with the same tag replace each other instead of piling up. */
  tag: string
}

/**
 * Vibrates where it can and, if allowed and nobody is looking at the page, shows a system
 * notification (a visible page already shows the change). Never throws.
 */
export async function notify({ title, body, url, tag }: AppNotification): Promise<void> {
  try {
    navigator.vibrate?.([200, 100, 200])
  } catch {
    // Some browsers throw without a recent tap on the page.
  }
  if (notificationSupport() !== 'granted' || document.visibilityState === 'visible') return
  const options: NotificationOptions = { body, tag, data: { url }, icon: '/icon-192.png', badge: '/icon-192.png' }
  try {
    const registration = await serviceWorker()
    if (registration) await registration.showNotification(title, options)
    else new Notification(title, options)
  } catch {
    // A blocked or failed notification must never break the page: it already shows the change.
  }
}
