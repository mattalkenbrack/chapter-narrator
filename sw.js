// Keeps Chapter Narrator on this device so it works without internet.
// The version changes whenever the app changes, which makes phones pick up the new copy.
const CACHE = 'chapter-narrator-6cac7d559b';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => {
  // fetch fresh copies from the website (not the browser's short-term cache), or an update could save the old page
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    // the app page: ask the website first (a quick "unchanged" answer if nothing's new), use the saved copy when offline
    e.respondWith((async () => {
      try {
        const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 6000);
        const res = await fetch(new Request(url.origin + url.pathname, { cache: 'no-cache', signal: ctrl.signal }));
        clearTimeout(timer);
        if (res.ok) { const c = await caches.open(CACHE); await c.put('./index.html', res.clone()); await c.put('./', res.clone()); }
        return res;
      } catch (err) {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
