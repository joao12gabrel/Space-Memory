// Space Memory service worker: só assets estáticos versionados same-origin.
// HTML/version.json e tudo o resto (cross-origin, APIs, imagens remotas)
// nunca entram em cache — sem servir app antiga nem guardar respostas.
const C = 'sm-static-v467b';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));
function isVersionedStatic(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.endsWith('/') || url.pathname.endsWith('index.html') || url.pathname.endsWith('version.json')) return false;
  const hashedAsset = /\/assets\/[^/]+-[A-Za-z0-9_-]{6,}\.(js|css|woff2?|png|jpe?g|webp|svg)$/.test(url.pathname);
  const versioned = url.searchParams.has('v') && /\.(js|css|woff2?|png|jpe?g|webp|svg|ico)$/.test(url.pathname);
  return hashedAsset || versioned;
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (e.request.mode === 'navigate' || url.pathname.endsWith('index.html') || url.pathname.endsWith('version.json')) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }));
    return;
  }
  if (!isVersionedStatic(url)) return; // rede direta, sem cache
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(C).then((cache) => cache.put(e.request, copy)).catch(() => undefined);
      }
      return res;
    }))
  );
});

// v384 tocar na notificação abre/foca a app (Vídeos/Biblioteca).
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { for (const c of cs) { if ('focus' in c) return c.focus(); } return clients.openWindow('./?v=447'); })); });
