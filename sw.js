// Legt die App für den Offline-Betrieb ab. Bei Änderungen CACHE hier und VERSION in app.js erhöhen, dann node stempel.mjs.
const CACHE = 'zapbank-32';
// AB: Partien ab dieser Version laufen mit dieser Fassung weiter. Nur dann gibt es den Wechsel mitten in der Partie. Vorher mit alten Spielständen testen!
const AB = 16;
const NEU = 'Koop-Spiele komplett überarbeitet: ein großes gemeinsames Bild, ein Bedienfeld für jeden und Tempo ohne Grenze.'; // ein Satz für den Hinweis in der App
// Vorschaubilder der Minispiele
const IDS = 'abfahrt angeln angler asteroiden ausbruch ballon blase blick blitz bombe dauerton drachen ei eis enten eule farbe flitzer floss frosch frost geister gipfel gluehwurm golf grat hyper igel jaeger kanone karussell kette kisten klebekugel komet kopfueber kran kreisel kristall kurven labyrinth laser laternen lichtspur mauer maulwurf mond murmeln nacht obst parken pilzkorb planet pong puck pusteparty rennbahn ringflug roehre rohre rufkugel schafe schatten scheiben schlange schreiflug schwinger seil singvogel sirene socken spirale stadt staub steine sternbild strasse stuhl tablett takt tau tonsprung tor tunnel uhrwerk waage wolken zeit'.split(' ');
const FILES = ['./', 'index.html', 'style.css', 'wache.js', 'rahmen.js', 'app.js', 'auftakt.js', 'rand.js', 'runde.js', 'runde2.js', 'bank.js', 'card.js', 'draw.js', 'games.js', 'arcade.js', 'modern.js', 'koop.js', 'ausbruch.js', 'stimme.js', 'stimmspiele.js', 'neigung.js', 'neigungsspiele.js', 'play.js', 'manifest.webmanifest', 'fonts/rubik-latin-500-normal.woff2', 'fonts/rubik-latin-800-normal.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...IDS.map((id) => `vorschau/${id}.webp`)];
// Ende der Liste
const SUMS = {"./":"c2018d758e5dbf87","index.html":"c2018d758e5dbf87","style.css":"10c79f3207adf6f7","wache.js":"80ca584ec1c3d834","rahmen.js":"f539adb6b10f5e04","app.js":"2a3a2d57458ab253","auftakt.js":"18b92617f5c56c6e","rand.js":"abed13ee6fa592d9","runde.js":"6a9af0f3537b288b","runde2.js":"d1b9565eea541a17","bank.js":"2f97f43a0b82e502","card.js":"9a4f960024ece46f","draw.js":"c4f9c0e46dadc2e3","games.js":"a032d0e05279b0a3","arcade.js":"59dbf42146beae80","modern.js":"5df71a21da797082","koop.js":"df05e70170b67152","ausbruch.js":"9bf50c858e309097","stimme.js":"a334d3c6736af2c6","stimmspiele.js":"c5f0c6f2b6df811f","neigung.js":"af9a8221ce024dae","neigungsspiele.js":"862e2f30fcd7ee19","play.js":"f813cc5b741d0a2f","manifest.webmanifest":"a838b20b78d504d6","fonts/rubik-latin-500-normal.woff2":"e55ac30273ff4f0d","fonts/rubik-latin-800-normal.woff2":"73836a6aec900d7a","icons/icon-180.png":"ce2bb3dd1db1b084","icons/icon-192.png":"188fba8a9fc34b70","icons/icon-512.png":"471d953f13c2d79c","vorschau/abfahrt.webp":"1081fbba413fc03d","vorschau/angeln.webp":"c2753e133499c308","vorschau/angler.webp":"8240936902b6cbe2","vorschau/asteroiden.webp":"ce502a1c5b4501d1","vorschau/ausbruch.webp":"3ddb6a1fcc94dd39","vorschau/ballon.webp":"99104f2ae44d218c","vorschau/blase.webp":"78ebf6b5ad104d28","vorschau/blick.webp":"4015e3387d8f95c6","vorschau/blitz.webp":"fcd5969fc3cfe1cb","vorschau/bombe.webp":"41c8268aba272e21","vorschau/dauerton.webp":"3b03d4fca46db623","vorschau/drachen.webp":"153c11649286a193","vorschau/ei.webp":"d9907d508adbb1fc","vorschau/eis.webp":"4c096a5539cc8c91","vorschau/enten.webp":"d384cefcc8fdc0de","vorschau/eule.webp":"aea6d53e1449e146","vorschau/farbe.webp":"383341b50f369bef","vorschau/flitzer.webp":"862d87ed86026186","vorschau/floss.webp":"c3aca06a47a7deb4","vorschau/frosch.webp":"56ac678b45c4b2c8","vorschau/frost.webp":"0d20ef9440f4ef74","vorschau/geister.webp":"f4f441ef956e2922","vorschau/gipfel.webp":"b43d7c0f344c6344","vorschau/gluehwurm.webp":"c1bd2acb9cce6a86","vorschau/golf.webp":"7102670ad6d96804","vorschau/grat.webp":"21511583ca35dd46","vorschau/hyper.webp":"2718107327e3ef7c","vorschau/igel.webp":"3ce3c1a7ef04c87c","vorschau/jaeger.webp":"29df219f60117880","vorschau/kanone.webp":"44e1f75c387b24f8","vorschau/karussell.webp":"eeb8f48b52bacb9e","vorschau/kette.webp":"2d76e644b68c2593","vorschau/kisten.webp":"ae66b98481386516","vorschau/klebekugel.webp":"a147b2a6b587ff3a","vorschau/komet.webp":"ec82f4e109920232","vorschau/kopfueber.webp":"1c9213459997a402","vorschau/kran.webp":"296a3edb210bcb6d","vorschau/kreisel.webp":"9b2887e40c8c529b","vorschau/kristall.webp":"2908c9dd06c5c9a3","vorschau/kurven.webp":"20d1437a730183ba","vorschau/labyrinth.webp":"cacc25f4a028c6f1","vorschau/laser.webp":"5a5edbb0c9de0c5a","vorschau/laternen.webp":"1b90d69dd9ea11c7","vorschau/lichtspur.webp":"393682a9b23a189f","vorschau/mauer.webp":"23a192aa4d079e2e","vorschau/maulwurf.webp":"7d4cd569b72845d9","vorschau/mond.webp":"27b7c9999d8a6e83","vorschau/murmeln.webp":"d919040cf036b66b","vorschau/nacht.webp":"81e4e4dd2f0ebdf5","vorschau/obst.webp":"a16983e241fa5ad0","vorschau/parken.webp":"fbaf1e0d9afc8af3","vorschau/pilzkorb.webp":"03937841b48175da","vorschau/planet.webp":"7dce13555be93974","vorschau/pong.webp":"466a34883933d8cb","vorschau/puck.webp":"e9c37440cf63746c","vorschau/pusteparty.webp":"9e2d9bcf64bd3091","vorschau/rennbahn.webp":"5432b329936acb66","vorschau/ringflug.webp":"d49c9de477c985f8","vorschau/roehre.webp":"762f8f791ed8e552","vorschau/rohre.webp":"8084b408e7126f7b","vorschau/rufkugel.webp":"4ef57acd99e3b739","vorschau/schafe.webp":"6498848127e141c6","vorschau/schatten.webp":"952993c6afc03ef4","vorschau/scheiben.webp":"22dc2f7dab5763ff","vorschau/schlange.webp":"fccc45ebf9d75663","vorschau/schreiflug.webp":"597250a2d28a474e","vorschau/schwinger.webp":"dba236bdb3329faa","vorschau/seil.webp":"90febdbec1e80b0b","vorschau/singvogel.webp":"591f69dc1243db0d","vorschau/sirene.webp":"8286c1397ce2bd49","vorschau/socken.webp":"9269cbdafbd1ae0e","vorschau/spirale.webp":"932b72acf6eaf813","vorschau/stadt.webp":"c90aebc46a6e0c43","vorschau/staub.webp":"41938453ff796d08","vorschau/steine.webp":"26e478e3a613ed17","vorschau/sternbild.webp":"99111c0c5d513b77","vorschau/strasse.webp":"ca4b7f63659d12bd","vorschau/stuhl.webp":"b1eb8627fe07973c","vorschau/tablett.webp":"08cb0a6ec4172433","vorschau/takt.webp":"467543d00b32a2eb","vorschau/tau.webp":"b474a13d0fb17e57","vorschau/tonsprung.webp":"4460a2cb7acb58cd","vorschau/tor.webp":"9a71594042590488","vorschau/tunnel.webp":"ab0b1bfa480550e4","vorschau/uhrwerk.webp":"4559d9ba11f271cb","vorschau/waage.webp":"adc7e2e22f6faf7b","vorschau/wolken.webp":"9f5d5a8f8f2e10bb","vorschau/zeit.webp":"9a8a2b3a3f32ab05"};
const num = (k) => +(/^zapbank-(\d+)$/.exec(k)?.[1] || 0), SAFE = 25; // Erst ab 25 kann eine Fassung geprüft übernehmen und zurückgeben
const box = () => caches.open('zap-sicherung');
const note = async (k) => (await (await box()).match(k))?.text();
// Welche Fassung läuft: sonst die eigene, nach einem Rückzug oder ohne Zustimmung die vorige
const chosen = async () => { const k = await note('wahl'); return k && num(k) >= SAFE && await caches.has(k) ? k : CACHE; };
// Die Fassungen 1 bis 3 kennen das Pop-up für neue Versionen nicht. Sie werden sofort abgelöst und neu geladen.
const ancient = async () => (await caches.keys()).some((k) => /^zapbank-[123]$/.test(k));
// Jede Datei wird geprüft. Passt eine nicht, etwa weil der Server noch alte und neue mischt, gilt die ganze Version als nicht geladen.
async function load(c, f) {
  const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(`${f}: ${r.status}`);
  const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  if (sum !== SUMS[f]) throw new Error(`${f} passt nicht zu ${CACHE}`);
  await c.put(f, r);
}
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  try { await Promise.all(FILES.map((f) => load(c, f))); } catch (err) { await caches.delete(CACHE); throw err; }
  if (await ancient()) await self.skipWaiting();
})()));
// Die neue Fassung wartet, bis die App sie nach einem Tippen freigibt.
self.addEventListener('message', (e) => {
  if (e.data === 'jetzt') e.waitUntil((async () => { await (await box()).put('frei', new Response(CACHE)); await self.skipWaiting(); })());
  if (e.data === 'info') e.ports[0].postMessage({ version: num(CACHE), ab: AB, neu: NEU });
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const old = await ancient(), all = (await caches.keys()).filter((k) => k.startsWith('zapbank-') && k !== CACHE), b = await box();
  const k = await note('wahl'), last = k && all.includes(k) ? k : all.sort((x, y) => num(y) - num(x))[0], keep = num(last) >= SAFE ? last : null; // Die vorige Fassung bleibt für den Rückweg liegen
  // Wurde die App ganz geschlossen, übernimmt der Browser von selbst. Ohne Tippen läuft trotzdem die vorige Fassung weiter.
  if (keep && await note('frei') !== CACHE) await b.put('wahl', new Response(keep)); else await b.delete('wahl');
  await Promise.all(all.filter((x) => x !== keep).map((x) => caches.delete(x)));
  await self.clients.claim();
  if (old) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET') e.respondWith(chosen().then((k) => caches.open(k)).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
