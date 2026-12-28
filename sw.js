// Legt die App für den Offline-Betrieb ab. Bei Änderungen die Version erhöhen.
const CACHE = 'zapbank-1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'bank.js', 'card.js', 'games.js', 'manifest.webmanifest', 'fonts/rubik-latin-500-normal.woff2', 'fonts/rubik-latin-800-normal.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('zapbank-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
