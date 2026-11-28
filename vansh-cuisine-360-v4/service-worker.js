'use strict';

const PREFIX = 'vansh-cuisine-360-v3-';
const CACHE = PREFIX + '2026-11-27-v4-prod-2';

const CORE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './menu-data.json',
  './manifest.json',
  './assets/icons/icon-192.svg',
  './assets/icons/icon-512.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/images/hero-feast.webp',
  './assets/images/hero-feast-sm.webp',
  './assets/images/dining-ambience.webp',
  './assets/images/dining-ambience-sm.webp',
  './assets/images/cat-burger.webp',
  './assets/images/cat-burger-sm.webp',
  './assets/images/cat-pizza.webp',
  './assets/images/cat-pizza-sm.webp',
  './assets/images/cat-pasta.webp',
  './assets/images/cat-pasta-sm.webp',
  './assets/images/cat-sandwich.webp',
  './assets/images/cat-sandwich-sm.webp',
  './assets/images/cat-momos.webp',
  './assets/images/cat-momos-sm.webp',
  './assets/images/cat-milkshakes.webp',
  './assets/images/cat-milkshakes-sm.webp',
  './assets/images/cat-dosa.webp',
  './assets/images/cat-dosa-sm.webp',
  './assets/images/cat-main-course.webp',
  './assets/images/cat-main-course-sm.webp',
  './assets/images/cat-thali.webp',
  './assets/images/cat-thali-sm.webp',
  './assets/images/cat-rice-biryani.webp',
  './assets/images/cat-rice-biryani-sm.webp',
  './assets/images/cat-eggless-cakes.webp',
  './assets/images/cat-eggless-cakes-sm.webp',
  './assets/images/cat-mocktails.webp',
  './assets/images/cat-mocktails-sm.webp'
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