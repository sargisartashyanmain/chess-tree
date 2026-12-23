// Работа без интернета. Списки и версию подставляет сборка (vite.config.ts).
const VERSION = '__VERSION__'
const FILES = __FILES__
const SITE = `site-${VERSION}`
// Движок большой и меняется редко: храним отдельно и качаем, когда он понадобился.
const ENGINE = 'engine-__ENGINE__'
const mine = (name) => /^(site|engine)-/.test(name)

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SITE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (mine(name) && name !== SITE && name !== ENGINE) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return
  // Страницу берём из сети, чтобы обновления приходили сразу; без сети — сохранённую.
  // no-cache: GitHub Pages разрешает браузеру 10 минут показывать старую страницу, поэтому каждый раз сверяемся с сервером.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).catch(() => caches.match('./', { cacheName: SITE, ignoreVary: true })))
    return
  }
  e.respondWith(
    (async () => {
      // Скрипты запрашиваются с заголовком Origin, а сохранены без него: Vary не должен этому мешать.
      const saved = await caches.match(e.request, { ignoreSearch: true, ignoreVary: true })
      if (saved) return saved
      const res = await fetch(e.request)
      if (res.ok && url.pathname.includes('/engine/')) {
        const copy = res.clone()
        e.waitUntil(caches.open(ENGINE).then((c) => c.put(e.request, copy)))
      }
      return res
    })(),
  )
})
