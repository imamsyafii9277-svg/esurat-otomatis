/* Cache kerangka aplikasi; data dari Apps Script tidak pernah di-cache */
const CACHE = 'esurat-v1.0.0';
const ASET = ['./', './index.html', './css/style.css', './js/config.js', './js/api.js', './js/pages.js', './js/app.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASET))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(u.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  /* tampilkan dari cache, perbarui di belakang */
  e.respondWith(caches.open(CACHE).then(async c => {
    const ada = await c.match(e.request);
    const baru = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => ada);
    return ada || baru;
  }));
});
