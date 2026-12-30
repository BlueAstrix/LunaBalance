const CACHE = 'lunabalance-v1';
const LOCAL = ['./LunaBalance.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const SCRIPTS = [
  'https://cdn.tailwindcss.com/3.4.17',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
  'https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js'
];
const MODULES = ['app', 'auth', 'firestore'].map(n => `https://www.gstatic.com/firebasejs/11.6.1/firebase-${n}.js`);
const HOSTS = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'unpkg.com', 'www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...LOCAL, ...MODULES]);
    await Promise.all(SCRIPTS.map(async url => cache.put(url, await fetch(url, { mode: 'no-cors' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('lunabalance-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const local = url.origin === self.location.origin;
  if (!local && !HOSTS.includes(url.hostname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const save = res => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; };
    // Your own files: newest version when online, cached copy when offline
    if (local) {
      try { return save(await fetch(req)); }
      catch { return (await cache.match(req, { ignoreSearch: true })) || Response.error(); }
    }
    // Libraries and fonts: cached first
    return (await cache.match(req)) || save(await fetch(req));
  })());
});
