/* Samlingen service worker – cache-first, slik at appen virker uten nett.
   CACHE-linja settes av verktøy/publiser.py ut fra innholdet i appen. Ikke endre den for hånd.
   Dataene (samlingen, omslagene) hentes fra det private lageret av appen selv og ligger i IndexedDB.
   Bare egne cacher («samlingen-…») ryddes: Camp Kalori deler nettadressen. */
const CACHE = 'samlingen-ae8c7efe3a';
const FILES = ['./', './index.html', './manifest.json', './zxing.min.js', './ikon-180.png', './ikon-192.png', './ikon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('samlingen-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return;  // GitHub, Wikidata og bokoppslag caches aldri her
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
