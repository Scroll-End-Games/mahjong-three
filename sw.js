// Playing without internet (design-v1_5.md, section 8): this worker keeps
// every file of the game in one cache and answers from it first.
//
// The cache is named "mahjong-three-" followed by the version of texts.js,
// which a worker cannot import, so it is written out here. A phone fetches
// the game anew only when this file has changed: every release changes
// VERSION here and in texts.js together.
//
// Slatefall, the owner's other game, lies beside this one at the same address,
// and the browser keeps one set of caches for both. So this worker makes,
// reads and deletes only caches whose names begin with "mahjong-three-": a
// cache named otherwise is never touched.
const VERSION = "0.1.0";
const PREFIX = "mahjong-three-";
const CACHE = PREFIX + VERSION;

// Every file of the game (design section 2), and "./", the address the game
// opens at. A file left out here stops the game when it is offline.
const FILES = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "core.js",
  "stages.js",
  "tiles.js",
  "bitmaps.js",
  "texts.js",
  "store.js",
  "sound.js",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
];

// On install: fetch every file afresh, past the browser's own cache, and take
// over at once.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

// On activate: delete this game's older copies, and nothing else, then serve
// the pages that are open already.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names
        .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
        .map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// Every GET request to the game's own site is answered from this cache first,
// then from the network. Any other request is left to the browser.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(answer(request));
});

// Only reads the cache, so it never makes one: a page still served by an older
// worker while a newer one cleans up cannot bring an old copy back. A cache
// that cannot be read, on a phone whose storage is broken, counts as empty, so
// the game still comes from the network.
async function answer(request) {
  const kept = await caches.match(request, { cacheName: CACHE, ignoreSearch: true }).catch(() => undefined);
  if (kept) return kept;
  try {
    return await fetch(request);
  } catch (error) {
    // Without a connection, a page the cache does not hold gets the game's page.
    if (request.mode === "navigate") {
      const page = await caches.match("index.html", { cacheName: CACHE });
      if (page) return page;
    }
    throw error;
  }
}
