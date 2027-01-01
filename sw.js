/* Petite Fortune : fonctionnement sans internet.
   Les fichiers de l'appli sont gardés sur le téléphone ; les polices de Google le sont à la première ouverture.
   Changer VERSION à chaque mise en ligne : le téléphone prend alors la nouvelle version à l'ouverture suivante. */
const VERSION = 'pf-2027-01-01-15';
const POLICES = 'pf-polices';
const FICHIERS = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest', 'guide.enc',
  'icones/apple-touch-icon.png', 'icones/icone-192.png', 'icones/icone-512.png'];

/* cache: 'reload' : toujours les fichiers neufs du serveur, jamais la copie du navigateur (GitHub Pages la garde 10 minutes :
   sans cela, 2 mises à jour rapprochées laissaient l'ancien programme sous le nouveau numéro, vu le 22/12/2026) */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(cles => Promise.all(cles.filter(k => k.startsWith('pf-') && k !== VERSION && k !== POLICES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(POLICES).then(async c => {
      const vu = await c.match(req);
      if (vu) return vu;
      const r = await fetch(req);
      if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
      return r;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('index.html').then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
