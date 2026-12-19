const CACHE = 'av-picker-v21';
const COVER_CACHE = 'av-covers-v1';
const ASSETS = [
  './index.html', './manifest.json',
  './data.json', './data-meta.json', './data-titles.json', './data-javranking.json', './data-javdb.json', './data-jable.json',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'
];
const COVER_HOSTS = ['static.javranking.cc', 'pics.dmm.co.jp', 'fourhoi.com'];
const MAX_COVERS = 300;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== COVER_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trimCovers(cache) {
  const keys = await cache.keys();
  const excess = keys.length - MAX_COVERS;
  if (excess > 0) {
    for (let i = 0; i < excess; i++) await cache.delete(keys[i]);
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 封面图缓存（跨域），看过的封面可离线显示
  if (url.origin !== location.origin) {
    if (req.destination === 'image' && COVER_HOSTS.includes(url.hostname)) {
      e.respondWith(caches.open(COVER_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const r = await fetch(req);
          if (r && (r.ok || r.type === 'opaque')) {
            cache.put(req, r.clone()).then(() => trimCovers(cache));
          }
          return r;
        } catch (err) {
          return new Response('', { status: 504 });
        }
      }));
    }
    return;
  }

  // 本站资源网络优先，离线回退缓存
  e.respondWith(
    fetch(req, req.mode === 'navigate' ? { cache: 'no-cache' } : undefined)
      .then((r) => {
        if (r && r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return r;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const indexUrl = new URL('./index.html', self.location.href).href;
          const fallback = await caches.match(indexUrl);
          if (fallback) return fallback;
        }
        return new Response('离线中，且没有缓存内容。', { status: 504, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      })
  );
});
