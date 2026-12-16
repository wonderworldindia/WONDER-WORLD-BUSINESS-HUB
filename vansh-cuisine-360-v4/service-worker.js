'use strict';

const PREFIX = 'vansh-cuisine-360-v4-';
const CACHE = PREFIX + '2026-12-16-v4-6-customer-accounts';

const CORE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './staff-mode.js',
  './ordering-hub.js',
  './firebase-ordering.js',
  './ordering-hub.css',
  './menu-data.json',
  './manifest.json',
  './icon-192.svg',
  './icon-512.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './hero-feast.webp',
  './hero-feast-sm.webp',
  './dining-ambience.webp',
  './dining-ambience-sm.webp',
  './cat-burger.webp',
  './cat-burger-sm.webp',
  './cat-pizza.webp',
  './cat-pizza-sm.webp',
  './cat-pasta.webp',
  './cat-pasta-sm.webp',
  './cat-sandwich.webp',
  './cat-sandwich-sm.webp',
  './cat-momos.webp',
  './cat-momos-sm.webp',
  './cat-milkshakes.webp',
  './cat-milkshakes-sm.webp',
  './cat-dosa.webp',
  './cat-dosa-sm.webp',
  './cat-main-course.webp',
  './cat-main-course-sm.webp',
  './cat-thali.webp',
  './cat-thali-sm.webp',
  './cat-rice-biryani.webp',
  './cat-rice-biryani-sm.webp',
  './cat-eggless-cakes.webp',
  './cat-eggless-cakes-sm.webp',
  './cat-mocktails.webp',
  './cat-mocktails-sm.webp'
];

const SCOPE = new URL(self.registration.scope);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(
      CORE.map(async path => {
        try {
          const url = new URL(path, SCOPE);
          const response = await fetch(url, { cache: 'reload' });
          if (response.ok) {
            await cache.put(url, response);
          }
        } catch (_err) {
          // Non-fatal individual asset fetch failure during install
        }
      })
    );
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith(PREFIX) && key !== CACHE)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(SCOPE.href)) {
    return;
  }

  // Network-first for HTML navigation with offline fallback to cached index.html
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(new URL('./index.html', SCOPE), fresh.clone());
        }
        return fresh;
      } catch (_err) {
        return (
          (await caches.match(new URL('./index.html', SCOPE))) ||
          new Response('Offline page unavailable', { status: 503 })
        );
      }
    })());
    return;
  }

  // Network-first for menu-data.json so price/menu updates appear immediately when online
  if (url.pathname.endsWith('menu-data.json')) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(req, fresh.clone());
        }
        return fresh;
      } catch (_err) {
        const cached = await caches.match(req);
        if (cached) return cached;
        return new Response('{"error":"Offline data unavailable"}', {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    })());
    return;
  }

  // Cache-first with background refresh for static assets & WebP photography
  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const fresh = await fetch(req);
      if (fresh.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (_err) {
      if (url.pathname.endsWith('.json')) {
        return new Response('{"error":"Offline data unavailable"}', {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response('Resource unavailable offline', { status: 503 });
    }
  })());
});