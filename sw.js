const RELEASE='c7d19e1f88ae60d';
const ROOT = self.registration.scope
const PREFIX = 'cove-site:' + new URL(ROOT).pathname + ':'
const CACHE = PREFIX + RELEASE
const files = ['./', './manifest.webmanifest', './cove-180.png', './cove-192.png', './cove-512.png']
const pathFor = (request) => {
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  if (url.href === ROOT + 'index.html') return ROOT
  return url.href
}
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const queue = [...files]
      async function loadNext() {
        while (queue.length) {
          const file = queue.shift(),
            res = await fetch(file, { cache: 'reload', redirect: 'error' })
          if (
            !res.ok ||
            (file === './' && !(await res.clone().text()).includes('Cove · ADHD Life Planner')) ||
            (/\.(png|webp)$/.test(file) && !res.headers.get('Content-Type')?.startsWith('image/'))
          )
            throw Error('Incomplete Cove release')
          await cache.put(file, res)
        }
      }
      await Promise.all([loadNext(), loadNext(), loadNext()])
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      const obsolete = (await caches.keys()).filter((k) => k !== CACHE && k.startsWith(PREFIX))
      await Promise.all(obsolete.map((k) => caches.delete(k)))
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  if (
    event.request.mode === 'navigate' &&
    new URL(event.request.url).pathname === new URL('install/', self.registration.scope).pathname
  ) {
    event.respondWith(Response.redirect(new URL('?install=1', self.registration.scope).href, 302))
    return
  }
  if (event.request.method !== 'GET') return
  const path = pathFor(event.request)
  if (!files.some((f) => new URL(f, ROOT).href === path)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      return (await cache.match(path)) || fetch(event.request)
    })(),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then(
        (list) =>
          list.find((client) => client.url.startsWith(ROOT))?.focus() || self.clients.openWindow(ROOT),
      ),
  )
})
