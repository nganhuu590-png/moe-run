const CACHE_NAME = 'moe-run-offline-v22b';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './tracker.js',
  './science.js',
  './charts.js',
  './map.js',
  './storage.js',
  './auth-sync.js',
  './gym-visual.js',
  './manifest.webmanifest',
  './data/nhatrang-map.json.gz',
  './data/bmt-map.json.gz',
  './assets/bg-gym.png',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

const STATIC_CACHE_FIRST_RE = /\.(png|svg|ico|json|gz|webmanifest)$/i;

function fetchWithTimeout(req, ms = 2500) {
  if (typeof AbortController === 'undefined') return fetch(req);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(req, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          PRECACHE_ASSETS.map((url) => {
            const req = STATIC_CACHE_FIRST_RE.test(url) ? url : new Request(url, { cache: 'reload' });
            return cache.add(req);
          })
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Heavy static assets (map, background, icons): cache-first for instant 100% offline load
  if (STATIC_CACHE_FIRST_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetchWithTimeout(req, 4000).then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Code/UI (HTML, CSS, JS): fast 2.5s network timeout to beat "lie-fi" in alleys, instant cache fallback offline
  event.respondWith(
    fetchWithTimeout(req, 2500)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        })
      )
  );
});
