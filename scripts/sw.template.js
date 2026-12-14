/**
 * Service worker for the patrika (generated into dist/sw.js by the `patrika-offline` plugin
 * in vite.config.js; never edit dist/sw.js directly).
 *
 *  - On the first visit it keeps the app (page, code, fonts) and, unless the guest has
 *    Save-Data on, every page's artwork, so the patrika reopens instantly and works with
 *    weak or no signal (e.g. at the venue). The sharper 2x copies (@2x) are not fetched
 *    ahead: only screens that use them download them, and they are kept as they are seen.
 *  - The page itself is always fetched fresh when online (network first), so updates show
 *    straight away; the cached copy is only a fallback.
 *  - Built files have a content hash in their name, so they are served from the cache.
 *  - Music is left to the browser: it streams in byte ranges, which caches handle badly.
 *  - Each build has its own cache; older ones are deleted when the new worker takes over.
 */
const VERSION = '__VERSION__';
/** Paths relative to the site root: the app shell, then the artwork. */
const SHELL = __SHELL__;
const ARTWORK = __ARTWORK__;
const CACHE = `patrika-${VERSION}`;

const scoped = (path) => new URL(path, self.registration.scope).href;
const saveData = () => self.navigator.connection?.saveData === true;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL.map(scoped)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith('patrika-') && name !== CACHE).map((name) => caches.delete(name)));
      await self.clients.claim();
      // The artwork, one file at a time in the background: never competes much with the page.
      if (!saveData()) {
        const cache = await caches.open(CACHE);
        for (const path of ARTWORK) {
          const url = scoped(path);
          if (await cache.match(url, { ignoreVary: true })) continue;
          try {
            const response = await fetch(url);
            if (response.ok) await cache.put(url, response);
          } catch {
            break; // offline or failing: the rest is cached as the guest views it
          }
        }
      }
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Music and other ranged media: straight to the network (and the browser's own cache).
  if (request.headers.has('range') || request.destination === 'audio' || /\.(mp3|m4a|ogg|wav)$/i.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const fresh = await fetch(request);
          if (fresh.ok) cache.put(scoped('./'), fresh.clone());
          return fresh;
        } catch {
          return (await cache.match(scoped('./'), { ignoreVary: true })) ?? Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // ignoreVary: the page asks for its scripts with an Origin header that the copies kept
      // at install did not have; a host that answers "Vary: Origin" would otherwise make
      // them miss, and the patrika would open blank when offline. Every kept file has a
      // content hash in its name, so the copy is always the right one.
      const hit = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
      if (hit) return hit;
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') cache.put(request, response.clone());
      return response;
    })(),
  );
});
