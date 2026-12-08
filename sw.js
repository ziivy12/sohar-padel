/* صحار بادل أرينا — service worker: offline shell + notifications */
const CACHE = 'spa-20261208093735';
const SHELL = ['./', './index.html', './app.css', './core.js', './i18n.js', './pwa.js', './pub.js', './shop.js', './adm.js', './adm-shop.js',
  './admin/', './admin/index.html', './assets/logo-ig.jpg', './icons/app-192.png', './icons/admin-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(()=>{})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k!==CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// network first, cache as fallback (bookings must always be fresh)
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; })
    .catch(() => caches.match(r, { ignoreSearch: true })));
});
// server push (final version): payload {title, body, url, tag, app:'admin'|'pub'}
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch(_) { d = { title: 'صحار بادل أرينا', body: e.data && e.data.text() }; }
  const icon = d.app === 'admin' ? 'icons/admin-192.png' : 'icons/app-192.png';
  e.waitUntil(self.registration.showNotification(d.title || 'صحار بادل أرينا', { body: d.body || '', tag: d.tag, renotify: !!d.tag,
    lang: 'ar', dir: 'rtl', icon, badge: 'icons/badge-96.png', data: { url: d.url || self.registration.scope } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || self.registration.scope, self.location).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(w => w.url.split('#')[0] === url.split('#')[0]);
    return w ? w.focus() : clients.openWindow(url);
  }));
});
