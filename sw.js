// Legt die App für den Offline-Betrieb ab. Bei Änderungen CACHE hier und VERSION in app.js erhöhen.
const CACHE = 'zapbank-22';
// Vorschaubilder der Minispiele
const IDS = 'abfahrt angeln angler asteroiden ausbruch ballon blase blitz bombe dauerton drachen ei eis enten eule farbe flitzer frosch frost gluehwurm golf hyper igel jaeger karussell kisten klebekugel komet kopfueber kreisel kristall kurven labyrinth laser laternen lichtspur mauer maulwurf mond murmeln nacht obst pilzkorb planet pong puck pusteparty rennbahn ringflug rohre rufkugel schafe schatten scheiben schlange schreiflug seil singvogel sirene socken stadt steine sternbild strasse stuhl tablett takt tau tonsprung tor uhrwerk wolken zeit'.split(' ');
const FILES = ['./', 'index.html', 'style.css', 'rahmen.js', 'app.js', 'auftakt.js', 'rand.js', 'runde.js', 'runde2.js', 'bank.js', 'card.js', 'draw.js', 'games.js', 'arcade.js', 'ausbruch.js', 'stimme.js', 'stimmspiele.js', 'neigung.js', 'neigungsspiele.js', 'play.js', 'manifest.webmanifest', 'fonts/rubik-latin-500-normal.woff2', 'fonts/rubik-latin-800-normal.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...IDS.map((id) => `vorschau/${id}.webp`)];
// Die Fassungen 1 bis 3 kennen das Pop-up für neue Versionen nicht. Sie werden sofort abgelöst und neu geladen.
const ancient = async () => (await caches.keys()).some((k) => /^zapbank-[123]$/.test(k));
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
  .then(async () => { if (await ancient()) await self.skipWaiting(); })));
// Die neue Fassung wartet, bis die App sie nach einem Tippen freigibt oder ganz geschlossen wurde.
self.addEventListener('message', (e) => { if (e.data === 'jetzt') self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const old = await ancient();
  await Promise.all((await caches.keys()).filter((k) => k.startsWith('zapbank-') && k !== CACHE).map((k) => caches.delete(k)));
  await self.clients.claim();
  if (old) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET') e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
