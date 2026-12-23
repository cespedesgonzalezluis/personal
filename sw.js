'use strict';
// Cache only a public, data-free offline page. Never store app HTML,
// Supabase responses, OAuth callbacks, credentials or financial data.
const scope = self.registration.scope;
const prefix = 'personal-finance-offline:';
const cacheName = prefix + scope + ':v3';
const offlineURL = new URL('offline.html', scope).href;
const rootURL = new URL(scope);
const appURL = new URL('index.html', scope);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(offlineURL, {cache:'reload', credentials:'omit'}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix + scope + ':') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  // Leave all queries (including OAuth returns), other origins and paths alone.
  if (url.origin !== rootURL.origin || url.search ||
      (url.pathname !== rootURL.pathname && url.pathname !== appURL.pathname)) return;
  event.respondWith((async () => {
    try {
      return await fetch(request, {cache:'no-cache'});
    } catch {
      const cache = await caches.open(cacheName);
      const fallback = await cache.match(offlineURL);
      return fallback || new Response('Sin conexión. Vuelve a intentarlo con internet.', {
        status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}
      });
    }
  })());
});
