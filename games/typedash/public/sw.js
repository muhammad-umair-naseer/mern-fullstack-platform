/* TypeDash service worker: makes the game installable and fast to reopen.
 * - navigations: network first, falling back to the cached shell when offline
 * - the app's code (/v/<version>/...): cache first; an address never changes its content
 * - icons, fonts and photographs: stale-while-revalidate, for speed and offline use
 * - never caches /api, /og, /r or the socket
 * Push notifications (streak reminders) are handled at the bottom. */
// The server fills in both (server/index.js), so every release is a new worker
// with its own cache, and activating it deletes the caches of the others.
const CACHE = 'typedash-__VERSION__';
const CODE = ['__CODE__'];
const SHELL = ['/', '/app', '/manifest.webmanifest', '/icons/icon-192.png', ...CODE];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const isAsset = (url) => /^\/(v|icons|fonts|img)\//.test(url.pathname) || url.pathname === '/manifest.webmanifest';
/** The game and its own pages (/app/garage, ...) share one document: one cached shell. */
const shellOf = (path) => (/^\/app(\/|$)/.test(path) ? '/app' : '/');
const never = (url) => /^\/(api|og|r)\//.test(url.pathname) || url.pathname === '/sw.js';

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || never(url)) return;

  if (req.mode === 'navigate') {
    // the shell saved at install matches this worker's code, so it is not replaced here
    e.respondWith(fetch(req).catch(() => caches.match(shellOf(url.pathname))));
    return;
  }
  if (isAsset(url)) {
    if (url.pathname.startsWith('/v/')) {
      e.respondWith(caches.match(req, { ignoreVary: true }).then((cached) => cached || fetch(req)));
      return;
    }
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const cached = await c.match(req);
      const fresh = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
      return cached || (await fresh) || Response.error();
    }));
  }
});

/* ---- push (see server/notify.js): a streak or daily reminder ---- */
self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) { data = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(data.title || 'TypeDash', {
    body: data.body || 'Your streak is waiting.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: data.tag || 'typedash',
    data: { url: data.url || '/app' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/app';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => 'focus' in c);
    if (open) { open.navigate(url); return open.focus(); }
    return self.clients.openWindow(url);
  }));
});
