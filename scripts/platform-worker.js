const prefix = '24th-room-platform:' + self.registration.scope + ':'
const cacheName = prefix + '__BUILD_ID__'
const shell = __CORE_FILES__
const scope = new URL(self.registration.scope)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)))
  self.skipWaiting()
})
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    self.clients.claim(),
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)))),
  ]))
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  const path = url.pathname.slice(scope.pathname.length)
  if (path.startsWith('data/') || path.startsWith('museum/')) return
  if (event.request.mode === 'navigate' && ['', 'index.html'].includes(path)) {
    event.respondWith(fetch(event.request).catch(() => caches.open(cacheName).then(cache => cache.match('./index.html'))))
    return
  }
  if (!path.startsWith('assets/')) return
  event.respondWith(caches.open(cacheName).then(async cache => {
    const stored = await cache.match(event.request)
    if (stored) return stored
    const response = await fetch(event.request)
    if (response.ok) await cache.put(event.request, response.clone())
    return response
  }))
})
