/* فلوسي — service worker: أوفلاين كامل بعد أول فتح */
const CACHE = 'feloosi-v2';
const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'app-strings.js',
  'app-core.js',
  'app-data.js',
  'app-backup.js',
  'app-forms.js',
  'app-views.js',
  'app-update.js',
  'app.js',
  'version.json',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(ASSETS.map(u => fetch(new Request(u, { cache: 'reload' }))
        .then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); }))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  /* طلبات التحقق من النسخة لازم تروح للسيرفر نفسه، مش الكاش */
  if (url.searchParams.has('nocache')) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(resp => {
      const copy = resp.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return resp;
    }).catch(() => caches.match('index.html')))
  );
});
