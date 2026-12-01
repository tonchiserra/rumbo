// Rumbo · notification-only service worker (spec "Ride requests").
// It never intercepts requests: there is no fetch handler and no cache, so the site works exactly as
// without it. It only lets the pages show system notifications (Chrome on Android does not allow
// `new Notification()`) and, when one is tapped, focuses or opens the page it points to.

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url ?? '/', self.location.origin)
  if (target.origin !== self.location.origin) return

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const same = windows.find((client) => new URL(client.url).pathname === target.pathname)
      if (same) return same.focus()
      return self.clients.openWindow(target.href)
    })(),
  )
})
