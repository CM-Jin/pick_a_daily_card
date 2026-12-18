const CACHE = 'syg-daily-card-v5';
const ROOT = new URL('./', self.registration.scope).href;
const SHELL = ['','index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(path => new URL(path, ROOT).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('syg-daily-card-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isNav = request.mode === 'navigate' && url.href.startsWith(ROOT);
  const isOwnAsset = url.origin === self.location.origin && SHELL.includes(url.href);
  const isCardImage = request.destination === 'image' && url.origin === self.location.origin;
  if (!isNav && !isOwnAsset && !isCardImage) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isCardImage && !isOwnAsset) {
      const saved = await cache.match(request);
      if (saved) return saved;
    }
    try {
      const fresh = await fetch(request);
      if (fresh.ok) {
        try { await cache.put(request, fresh.clone()); } catch (_) {}
      }
      return fresh;
    } catch (error) {
      const saved = await cache.match(request);
      if (saved) return saved;
      if (isNav) return (await cache.match(ROOT)) || (await cache.match(new URL('index.html', ROOT).href)) || Response.error();
      return Response.error();
    }
  })());
});
