/* Offline-Speicher: bei jeder Änderung an der App VERSION erhöhen */
const VERSION = 'kellertraining-v11';
const DATEIEN = ['./', 'index.html', 'css/app.css', 'js/data.js', 'js/body.js', 'js/bewegung.js', 'js/app.js',
  'bilder/kb_goblet_squat_1.jpg', 'bilder/kb_goblet_squat_2.jpg',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
// Erst Netz (immer beim Server nachfragen, damit Updates sofort ankommen), ohne Netz aus dem Speicher
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((r) => {
      const kopie = r.clone();
      caches.open(VERSION).then((c) => c.put(e.request, kopie));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
