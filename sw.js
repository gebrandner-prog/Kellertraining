/* Offline-Speicher: bei jeder Änderung an der App VERSION erhöhen */
const VERSION = 'kellertraining-v19';
const DATEIEN = ['./', 'index.html', 'css/app.css', 'js/data.js', 'js/body.js', 'js/yoga.js', 'js/bewegung.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
// Übungsvideos (je .mp4 + Startbild .jpg) und Standbilder
const VIDEOS = ['kb_row', 'kb_deadlift', 'kb_goblet_clean', 'kb_goblet_squat', 'kb_clean_press', 'kb_horizontal_press', 'kb_curl',
    'kb_pullover', 'kb_halo_r', 'kb_halo_l', 'kb_swing', 'kb_press_einarmig', 'kb_lunge', 'kb_russian_twist',
    'kh_incline_press', 'kh_fly', 'kh_row', 'kh_shoulder_press', 'kh_lateral', 'kh_curl', 'kh_triceps', 'lh_bench',
    'pullup', 'chinup', 'hanging_knee', 'dips', 'dip_knee', 'rudern', 'ergometer', 'pushup', 'calf_raise'];
const YOGA = ['kopfstand', 'schulterstand', 'pflug', 'fisch', 'vorwaertsbeuge', 'kobra', 'halbe_heuschrecke', 'heuschrecke', 'bogen',
  'drehsitz', 'kraehe', 'pfau', 'hand_fuss', 'dreieck', 'totenstellung', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `sonnengebet_${n}`)];
const FILME = [...YOGA.map((n) => `bilder/yoga_${n}.jpg`), 'bilder/dead_hang.jpg', 'bilder/plank.jpg', ...VIDEOS.flatMap((id) => [`bilder/${id}.jpg`, `bilder/${id}.mp4`])];

self.addEventListener('install', (e) => {
  // Fehlt einmal ein Film (schlechtes Netz), soll die App trotzdem aktualisiert werden – er wird dann beim Ansehen geholt
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN)
    .then(() => Promise.all(FILME.map((f) => c.add(new Request(f, { cache: 'no-cache' })).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
// Filme: zuerst aus dem Speicher. Safari fragt Videos stückweise ab (Range) und braucht dafür eine 206-Antwort.
async function film(req) {
  const c = await caches.open(VERSION);
  let r = await c.match(req.url);
  if (!r) {
    r = await fetch(req.url, { cache: 'no-cache' });
    if (r.status !== 200) return r;
    await c.put(req.url, r.clone());
  }
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return r;
  const daten = await r.arrayBuffer(), n = daten.byteLength;
  const von = m[1] ? +m[1] : Math.max(0, n - +m[2]);
  const bis = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (von >= n) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(daten.slice(von, bis + 1), { status: 206, headers: {
    'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': String(bis - von + 1), 'Content-Range': `bytes ${von}-${bis}/${n}` } });
}
// Erst Netz (immer beim Server nachfragen, damit Updates sofort ankommen), ohne Netz aus dem Speicher
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.endsWith('.mp4')) { e.respondWith(film(e.request)); return; }
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((r) => {
      const kopie = r.clone();
      caches.open(VERSION).then((c) => c.put(e.request, kopie));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
