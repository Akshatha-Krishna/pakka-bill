const CACHE_PREFIX = 'pakka-bill-';
const CACHE_NAME = 'pakka-bill-v2';
const STATIC_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

async function cacheResponse(cache, url) {
  try {
    const response = await fetch(url, { cache: 'reload' });
    if (response && response.ok) {
      await cache.put(url, response.clone());
      return response;
    }
  } catch {
    // A single missing asset should not abort installation.
  }
  return null;
}

async function cacheAssetAndCssDependencies(cache, assetUrl) {
  const response = await cacheResponse(cache, assetUrl);
  if (!response || !assetUrl.endsWith('.css')) {
    return;
  }
  try {
    const css = await response.clone().text();
    const baseUrl = response.url || new URL(assetUrl, self.location.href).href;
    const references = new Set();
    const pattern = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
    let match = pattern.exec(css);
    while (match) {
      const reference = match[2].trim();
      if (
        reference &&
        !reference.startsWith('data:') &&
        !reference.startsWith('blob:')
      ) {
        try {
          const resolved = new URL(reference, baseUrl);
          if (resolved.origin === self.location.origin) {
            references.add(resolved.href);
          }
        } catch {
          // Ignore malformed CSS references.
        }
      }
      match = pattern.exec(css);
    }
    await Promise.all(
      Array.from(references).map((url) => cacheResponse(cache, url)),
    );
  } catch {
    // CSS dependency discovery is best-effort.
  }
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  const indexResponse = await cacheResponse(cache, './index.html');
  if (!indexResponse) {
    await Promise.all(STATIC_FILES.map((file) => cacheResponse(cache, file)));
    return;
  }
  const indexHtml = await indexResponse.clone().text();
  await cache.put(new URL('./', self.registration.scope).href, indexResponse);

  const assetUrls = new Set();
  const attributePattern = /(?:src|href)="(\.\/[^"]+)"/g;
  let match = attributePattern.exec(indexHtml);
  while (match) {
    const value = match[1];
    if (!value.endsWith('.webmanifest') && value !== './favicon.svg') {
      try {
        assetUrls.add(new URL(value, responseBase()).href);
      } catch {
        // Ignore malformed references.
      }
    }
    match = attributePattern.exec(indexHtml);
  }

  await Promise.all([
    ...STATIC_FILES.map((file) => cacheResponse(cache, file)),
    ...Array.from(assetUrls).map((url) =>
      cacheAssetAndCssDependencies(cache, url),
    ),
  ]);
}

function responseBase() {
  return new URL('./', self.registration.scope).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precache()
      .then(() => self.skipWaiting())
      .catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  if (url.pathname.endsWith('/sw.js')) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const scopeUrl = new URL('./', self.registration.scope).href;
        const indexUrl = new URL('./index.html', self.registration.scope).href;
        try {
          const response = await fetch(request, { cache: 'no-store' });
          if (response && response.ok) {
            await Promise.all([
              cache.put(scopeUrl, response.clone()).catch(() => undefined),
              cache.put(indexUrl, response.clone()).catch(() => undefined),
            ]);
          }
          return response;
        } catch {
          const cached =
            (await cache.match(request)) ||
            (await cache.match(scopeUrl)) ||
            (await cache.match(indexUrl));
          return (
            cached ||
            new Response('Pakka Bill is offline. Reconnect once to load it.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) {
        return cached;
      }
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          cache.put(request, response.clone()).catch(() => undefined);
        }
        return response;
      } catch {
        return (
          cached ||
          new Response('', { status: 504, statusText: 'Offline' })
        );
      }
    })(),
  );
});
