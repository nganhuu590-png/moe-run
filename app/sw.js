const CACHE_NAME = 'moe-run-offline-v43';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './admin.html',
  './admin.js',
  './styles.css',
  './app.js',
  './tracker.js',
  './science.js',
  './charts.js',
  './map.js',
  './router.js',
  './proof.js',
  './coach.js',
  './segments.js',
  './storage.js',
  './auth-sync.js',
  './gym-visual.js',
  './gym-catalog.js',
  './rank-fx.js',
  './features.js',
  './manifest.webmanifest',
  './data/nhatrang-map.json.gz',
  './data/bmt-map.json.gz',
  './assets/bg-gym.png',
  './assets/gym/goblet_squat_0.jpg',
  './assets/gym/goblet_squat_1.jpg',
  './assets/gym/glute_bridge_0.jpg',
  './assets/gym/glute_bridge_1.jpg',
  './assets/gym/calf_raise_0.jpg',
  './assets/gym/calf_raise_1.jpg',
  './assets/gym/dead_bug_0.jpg',
  './assets/gym/dead_bug_1.jpg',
  './assets/gym/push_up_0.jpg',
  './assets/gym/push_up_1.jpg',
  './assets/gym/back_squat_0.jpg',
  './assets/gym/back_squat_1.jpg',
  './assets/gym/rdl_0.jpg',
  './assets/gym/rdl_1.jpg',
  './assets/gym/split_squat_0.jpg',
  './assets/gym/split_squat_1.jpg',
  './assets/gym/barbell_row_0.jpg',
  './assets/gym/barbell_row_1.jpg',
  './assets/gym/side_plank_0.jpg',
  './assets/gym/side_plank_1.jpg',
  './assets/gym/deadlift_0.jpg',
  './assets/gym/deadlift_1.jpg',
  './assets/gym/single_leg_rdl_0.jpg',
  './assets/gym/single_leg_rdl_1.jpg',
  './assets/gym/pogo_jump_0.jpg',
  './assets/gym/pogo_jump_1.jpg',
  './assets/gym/box_jump_0.jpg',
  './assets/gym/box_jump_1.jpg',
  './assets/gym/leg_raise_0.jpg',
  './assets/gym/leg_raise_1.jpg',
  './assets/gym/bench_press_0.jpg',
  './assets/gym/bench_press_1.jpg',
  './assets/gym/incline_db_press_0.jpg',
  './assets/gym/incline_db_press_1.jpg',
  './assets/gym/overhead_press_0.jpg',
  './assets/gym/overhead_press_1.jpg',
  './assets/gym/lateral_raise_0.jpg',
  './assets/gym/lateral_raise_1.jpg',
  './assets/gym/triceps_pushdown_0.jpg',
  './assets/gym/triceps_pushdown_1.jpg',
  './assets/gym/cable_crunch_0.jpg',
  './assets/gym/cable_crunch_1.jpg',
  './assets/gym/pull_up_0.jpg',
  './assets/gym/pull_up_1.jpg',
  './assets/gym/lat_pulldown_0.jpg',
  './assets/gym/lat_pulldown_1.jpg',
  './assets/gym/face_pull_0.jpg',
  './assets/gym/face_pull_1.jpg',
  './assets/gym/bicep_curl_0.jpg',
  './assets/gym/bicep_curl_1.jpg',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

const STATIC_CACHE_FIRST_RE = /\.(png|jpg|jpeg|svg|ico|json|gz|webmanifest)$/i;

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
  if (url.pathname.startsWith('/__/')) return;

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
