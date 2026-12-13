// Offline support: every page and module is cached on the first visit, so the ledger,
// typed meetings, seals, passports, the verify page, the debt check and the bank file all
// work with no internet. Network first (so a fresh deploy is picked up at once), cache when
// offline. The /api routes (optional Sarvam) are never cached.
const CACHE = 'sanghavani-v4';
const CORE = [
  './', 'index.html', 'verify.html', 'styles.css', 'icon.svg', 'manifest.webmanifest',
  'app.js', 'assistant.js', 'bankfile.js', 'data.js', 'debt.js', 'i18n.js', 'insights.js', 'languages.js',
  'ledger.js', 'lexicon-south.js', 'lines-south.js', 'parser.js', 'passbook.js', 'passport.js', 'sha256.js', 'speech.js', 'translit.js',
  'ui-text.js', 'verify.js', 'vendor/qrcode.js', 'demo-audio/player.js', 'demo-audio/clips.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('sanghavani-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/healthz') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(req);
      if (fresh.ok && fresh.type === 'basic') cache.put(req, fresh.clone());
      return fresh;
    } catch {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
      return Response.error();
    }
  })());
});
