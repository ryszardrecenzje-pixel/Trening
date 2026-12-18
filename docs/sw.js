// Service worker: aplikacja działa offline, animacje ćwiczeń są zapamiętywane po pierwszym obejrzeniu.
const VER = 'trening-v2.5.1';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'exercises.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VER && k !== 'trening-media').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // GIF-y i czcionki: najpierw pamięć podręczna
  if (url.pathname.includes('/anim/') || url.hostname.endsWith('jsdelivr.net') || url.hostname.includes('fonts.g')) {
    e.respondWith(caches.open('trening-media').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  // pliki aplikacji: sieć z powrotem do pamięci (zawsze najnowsza wersja, a offline – zapisana)
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) caches.open(VER).then(c => c.put(req, res.clone()));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
  }
});
