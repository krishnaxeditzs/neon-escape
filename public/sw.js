/* NEON ESCAPE — lightweight offline support for the installed web app. */
const CACHE_NAME = 'neon-escape-pwa-v1';
const APP_SCOPE = self.registration.scope;
const APP_ROOT = new URL('./', APP_SCOPE).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch(APP_ROOT, { cache: 'reload' });
    if (!response.ok) throw new Error('Could not cache the app shell.');
    await cache.put(APP_ROOT, response.clone());

    // Pre-cache the built Vite entry bundles referenced by the app shell.
    const html = await response.text();
    const assetPaths = [...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))["']/g)]
      .map((match) => new URL(match[1], APP_ROOT).href)
      .filter((url) => url.startsWith(APP_SCOPE));

    await Promise.all(assetPaths.map(async (url) => {
      try {
        const asset = await fetch(url, { cache: 'reload' });
        if (asset.ok) await cache.put(url, asset);
      } catch {
        // Runtime requests can populate this cache later when online.
      }
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('neon-escape-pwa-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (!url.href.startsWith(APP_SCOPE)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = await fetch(request);
        if (fresh.ok) await cache.put(APP_ROOT, fresh.clone());
        return fresh;
      } catch {
        return (await cache.match(APP_ROOT)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) {
      event.waitUntil(fetch(request).then((fresh) => {
        if (fresh.ok) return cache.put(request, fresh);
        return undefined;
      }).catch(() => undefined));
      return cached;
    }

    try {
      const fresh = await fetch(request);
      if (fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    } catch {
      return Response.error();
    }
  })());
});
