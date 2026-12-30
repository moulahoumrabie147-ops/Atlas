// Service worker d'Atlas : l'application s'ouvre même sans réseau (dernière version vue).
// Réseau d'abord pour avoir toujours la dernière version, cache en secours. Les appels à Supabase ne passent pas ici.
const CACHE = 'atlas-v1';
const SHELL = ['./', 'index.html', 'confidentialite.html', 'css/style.css', 'css/back.css', 'js/config.js', 'js/sb.js', 'js/data.js', 'js/data-ar.js',
  'js/app.js', 'js/icons.js', 'js/back.js', 'js/vendor/supabase-2.119.2.js', 'vendeur/', 'vendeur/app.js', 'admin/', 'admin/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match(r.mode === 'navigate' ? 'index.html' : r))));
});
