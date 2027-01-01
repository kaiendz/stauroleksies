// Κάθε έκδοση κατεβαίνει ολόκληρη και μετά μπαίνει στη θέση της παλιάς. Έτσι ανοίγει αμέσως, παίζει χωρίς
// ίντερνετ και δεν ανακατεύονται ποτέ αρχεία από δύο εκδόσεις. Το VERSION το γράφει το tools/version.py.
const VERSION = 'aa47a63008';
const CACHE = 'stavrolexa-' + VERSION;
const FILES = ['./', 'crossword.html', 'sudoku.html', 'style.css', 'common.js', 'home.js', 'crossword.js', 'puzzles.js', 'puzzles-old.js', 'sudoku.js', 'sudoku-data.js', 'tavli.html', 'tavli.js', 'tavli-engine.js', 'tavli-net.js', 'manifest.webmanifest', 'icons/icon.svg', 'bg/kafeneio.svg', 'bg/aigaio.svg', 'bg/elaionas.svg', 'bg/akropoli.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/commissioner-greek-wght-normal.woff2', 'fonts/commissioner-latin-wght-normal.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
  const r = await fetch(f + '?v=' + VERSION, { cache: 'reload' });
  if (!r.ok) throw new Error(f);
  await c.put(f, r);
})))); });
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('stavrolexa-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const page = e.request.mode === 'navigate' && /\/(index\.html)?$/.test(u.pathname);
  e.respondWith(caches.open(CACHE).then(c => c.match(page ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
