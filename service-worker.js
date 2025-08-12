/* Crakcio Store v3 – Service Worker (offline básico + caché de recursos) */
const VERSION = 'v1.0.0';
const STATIC_CACHE = `crakcio-static-${VERSION}`;
const DYNAMIC_CACHE = `crakcio-dyn-${VERSION}`;
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/css/style-a.css', '/css/style-b.css',
  '/js/app.js', '/js/ui/render.js', '/js/core/theme.js',
  '/images/logo-horizontal.png', '/images/favicon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(STATIC_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys
      .filter((k) => ![STATIC_CACHE, DYNAMIC_CACHE].includes(k))
      .map((k) => caches.delete(k))
    ))
  );
  self.clients.claim();
});

// Estrategias: cache-first para estáticos, network-first para HTML y JSON
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);

  // Ignora llamadas Supabase (deja pasar online)
  if (url.origin.includes('supabase.co')) return;

  // HTML → network-first
  if (req.mode === 'navigate' || req.headers.get('accept')?.includes('text/html')) {
    e.respondWith(networkFirst(req));
    return;
  }

  // CSS/JS/IMG → cache-first
  if ([ 'style', 'script', 'image' ].includes(req.destination)) {
    e.respondWith(cacheFirst(req));
    return;
  }

  // JSON/API → network-first
  if (req.headers.get('accept')?.includes('application/json')) {
    e.respondWith(networkFirst(req));
    return;
  }
});

async function cacheFirst(req){
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  cache.put(req, res.clone());
  return res;
}

async function networkFirst(req){
  const dyn = await caches.open(DYNAMIC_CACHE);
  try {
    const fresh = await fetch(req);
    dyn.put(req, fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await dyn.match(req) || await caches.match('/index.html');
    return cached;
  }
}