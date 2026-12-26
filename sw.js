// OCHE 2.7 - network-first update fix. Does not touch localStorage.
const CACHE = 'oche-score-v2.7-directional-recognition-1';
const HOME = new URL('./index.html', self.location.href).href;
const ASSETS = ['./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch(HOME, {cache:'no-store'});
    if (!response.ok) throw new Error('App unavailable');
    await cache.put(HOME, response);
    await Promise.allSettled(ASSETS.map(async path => {
      const url = new URL(path,self.location.href).href;
      const r = await fetch(url,{cache:'no-store'});
      if (r.ok) await cache.put(url,r);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith('oche-score-')&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope)) return;
  if(req.mode==='navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(req,{cache:'no-store'});
        if(response.ok && (url.pathname===new URL(HOME).pathname || url.pathname===new URL('./',self.location.href).pathname)) {
          try { await cache.put(HOME,response.clone()); } catch (_) {}
        }
        return response;
      } catch (_) {
        return (await cache.match(HOME)) || Response.error();
      }
    })());
  } else {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try { return await fetch(req,{cache:'no-cache'}); }
      catch (_) { return (await cache.match(req)) || Response.error(); }
    })());
  }
});
