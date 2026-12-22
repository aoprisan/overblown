// Cache-first service worker. __CACHE_VERSION__ is replaced at build time by
// tools/stamp-sw.mjs, so every deploy gets a fresh cache name and old caches
// are dropped on activate (CLAUDE.md: "versioned cache name bumped on every
// deploy").
//
// All paths are relative: GitHub Pages serves this project from /overblown/,
// not from the domain root, so absolute paths would break.

// Cache storage is shared by every site on the origin (all of <user>.github.io):
// only ever delete caches carrying our own prefix.
const PREFIX = 'overblown-';
const CACHE = PREFIX + '__CACHE_VERSION__';

const ASSETS = [
  './',
  './main.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './prototype/',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // main.js is not content-hashed: 'reload' keeps a stale HTTP-cached copy
      // from being pinned into the new version's cache.
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;

    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        cache.put(req, res.clone());
      }
      return res;
    } catch (err) {
      // offline and uncached — fall back to the shell for navigations
      if (req.mode === 'navigate') {
        const shell = await cache.match('./', { ignoreSearch: true });
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
