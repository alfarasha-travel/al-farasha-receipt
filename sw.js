/* Al Farasha Receipt – service worker (offline support). Bump V when you change icons/manifest. */
const V = 'alfarasha-v19';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Amiri:wght@400;700&display=swap'
];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await c.addAll(CORE);
    await Promise.all(LIBS.map(u => c.add(new Request(u)).catch(() => {})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(V);
    if (r.mode === 'navigate') {            // pages: network first (so updates arrive), cache when offline
      try { const n = await fetch(r.url, { cache: 'no-store' }); if (n && n.ok) c.put('./index.html', n.clone()); return n; }
      catch (_) { return (await c.match('./index.html')) || (await c.match('./')) || Response.error(); }
    }
    const hit = await c.match(r);            // everything else: cache first
    if (hit) return hit;
    try {
      const n = await fetch(r);
      if (n && (n.ok || n.type === 'opaque')) c.put(r, n.clone());
      return n;
    } catch (_) { return Response.error(); }
  })());
});
