const stem = 'the24throom:' + new URL(self.registration.scope).pathname + ':'
const cacheName = stem + '{{release}}'
const relative = value => new URL(value,self.registration.scope).href
const core = {{core}}
const shell = relative('./index.html')

self.addEventListener('install',event => {
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(core.map(relative))).then(()=>self.skipWaiting()))
})

self.addEventListener('activate',event => {
  event.waitUntil((async ()=>{
    const old = (await caches.keys()).filter(key=>key.startsWith(stem) && key!==cacheName)
    // An open tab from the preceding release can still read its cached chunks.
    await Promise.all(old.slice(0,-1).map(key=>caches.delete(key)))
    await self.clients.claim()
  })())
})

async function documentRequest(request) {
  const cache = await caches.open(cacheName)
  try {
    const response = await fetch(request,{cache:'no-cache'})
    if (response.ok) {
      if (new URL(request.url).pathname===new URL(shell).pathname || request.url.split('?')[0]===self.registration.scope) {
        const page = await response.clone().text()
        if (page.includes('/{{release}}/')) await cache.put(shell,response.clone())
      }
      return response
    }
    if (response.status<500) return response
  } catch { /* The cached copy can be used offline. */ }
  return await cache.match(request,{ignoreSearch:true}) || await cache.match(shell) ||
    new Response('The 24th Room is unavailable offline.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})
}

async function artworkRequest(request) {
  const hit = await caches.match(request)
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok && request.url.startsWith(relative('./{{release}}/'))) {
    try { await (await caches.open(cacheName)).put(request,response.clone()) } catch { /* Serve the response when storage is full. */ }
  }
  return response
}

self.addEventListener('fetch',event => {
  if (event.request.method!=='GET' || !event.request.url.startsWith(self.registration.scope)) return
  const url = new URL(event.request.url)
  if (event.request.mode==='navigate') event.respondWith(documentRequest(event.request))
  else if (/\/r[0-9a-f]{12}\//.test(url.pathname) && !/\/objekt\/(?:catalog|tiles|positions|approved)\//.test(url.pathname)) {
    event.respondWith(artworkRequest(event.request))
  }
})

self.addEventListener('message',event => {
  if (event.data?.type!=='keep-room' || !/^s(?:0[1-9]|1[0-9]|2[0-4])$/.test(event.data.id)) return
  if (event.data.release!=='{{release}}') return
  const files = [relative(`./{{release}}/src/rooms/${event.data.id}.js`)]
  if (typeof event.data.picture==='string' && event.data.picture.startsWith(relative('./{{release}}/portraits/'))) files.push(event.data.picture)
  event.waitUntil(caches.open(cacheName).then(cache=>Promise.allSettled(files.map(async file=>{
    if (!await cache.match(file)) await cache.add(file)
  }))))
})
