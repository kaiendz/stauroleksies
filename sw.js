// Πρώτα από το δίκτυο (για να έρχονται οι νέες εκδόσεις), αλλιώς από τη μνήμη (για χωρίς ίντερνετ ή αργό σήμα).
const CACHE = 'stavrolexa-v5';
const FILES = ['./', 'style.css', 'app.js', 'puzzles.js', 'manifest.webmanifest', 'icons/icon.svg', 'bg/kafeneio.svg', 'bg/aigaio.svg', 'bg/elaionas.svg', 'bg/akropoli.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/commissioner-greek-wght-normal.woff2', 'fonts/commissioner-latin-wght-normal.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('stavrolexa-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const net = fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(Promise.race([net, new Promise(ok => setTimeout(ok, 3000))]).catch(() => null)
    .then(async r => r || (await saved()) || net));
});
