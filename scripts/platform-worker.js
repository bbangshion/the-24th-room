const scope = new URL(self.registration.scope)
const prefix = '24th-room-platform:' + scope.href + ':'
const cacheName = prefix + '__BUILD_ID__'
const shell = __CORE_FILES__
const absolute = path => new URL(path, scope).href
const roots = new Set(shell.map(absolute))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    // Build a complete, revalidated offline shell before taking over.
    await cache.addAll(shell.map(path => new Request(absolute(path), {cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)))
    await self.clients.claim()
  })())
})

async function navigation(request) {
  let response
  try {
    response = await fetch(request, {cache:'no-cache'})
    if (response.status < 500) return response
  } catch { /* A saved shell is useful even if the connection disappears. */ }
  const cached = await caches.match(absolute('./index.html'), {cacheName})
  return cached || response || Response.error()
}

// Limit optional offline chunks. Never evict the entrypoint, styles or offline HTML.
let writes = Promise.resolve()
async function asset(request, event) {
  const cache = await caches.open(cacheName).catch(() => null)
  const hit = await cache?.match(request).catch(() => undefined)
  if (hit) return hit
  const response = await fetch(request)
  if (cache && response.ok && response.status === 200 && !response.redirected &&
      !/text\/html/i.test(response.headers.get('content-type') || '') &&
      !/no-store|private/i.test(response.headers.get('cache-control') || '')) {
    const copy = response.clone()
    writes = writes.then(async () => {
      const extras = (await cache.keys()).filter(x => !roots.has(x.url))
      for (const key of extras.slice(0, Math.max(0, extras.length - 63))) await cache.delete(key)
      await cache.put(request, copy)
    }).catch(() => {}) // A full disk must not prevent the network response.
    event.waitUntil(writes)
  }
  return response
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  const path = url.pathname.slice(scope.pathname.length)
  if (request.mode === 'navigate' && ['', 'index.html'].includes(path)) {
    event.respondWith(navigation(request))
  } else if (!url.search && !request.headers.has('range') && /^assets\/[^/]+-[\w-]{8,}\.(js|css|woff2?)$/.test(path)) {
    event.respondWith(asset(request, event))
  }
})
