// Playing without internet (design-v1_9.md, section 8): this worker keeps
// every file of the game in one cache and answers from it first.
//
// The cache is named "mahjong-three-" followed by the version of texts.js,
// which a worker cannot import, so it is written out here. A phone fetches
// the game anew only when this file has changed: every release changes
// VERSION here and in texts.js together.
//
// The digests: for some minutes after an upload GitHub's servers may still
// send a file of the older version, and no address the worker could ask for
// gets past them. So this file names, in DIGESTS, the SHA-256 of every file of
// its version, and the install keeps a file only when its bytes give that
// digest. While any file is still the old one, nothing is kept: the copy the
// phone holds plays on whole, and a later start of the game tries again. A
// worker cannot work the digests out before it has the files, so they are
// written out, as VERSION is: every release writes them anew with VERSION,
// and test/offline.test.js names each one that is not right, with the right one.
//
// Slatefall, the owner's other game, lies beside this one at the same address,
// and the browser keeps one set of caches for both. So this worker makes,
// reads and deletes only caches whose names begin with "mahjong-three-": a
// cache named otherwise is never touched.
const VERSION = "0.4.1";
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

// The SHA-256 of every file of FILES in this version, as game/ holds it, in 64
// lower-case hex characters. "./" is the page index.html, so it is checked
// against the digest of index.html.
const DIGESTS = {
  "index.html": "5231e40028353a8cbcdf7c785add1caa8bfe2b89543ed9e315ca2a2b7974dda0",
  "style.css": "d04a2eb3c64f7cfa843c4b799f2846c8aa5669eeb8b4925affbd9625a86749cb",
  "app.js": "135f4a4535527cc13e5dd69a23300459e2fcd17f637917ab769270a8f1b793e7",
  "core.js": "33f67c45a24039ba4d363dd4d5e550eb7464aeceadbcd8d9a64019c20e206bdf",
  "stages.js": "86407c6719bfd76b8fb27c49ac3376bd21493ca7c1ae4c1f462ebf459d720426",
  "tiles.js": "d6c10bc14f3c733cc9c27bdf2028379183c9e6b5579fcce095ab2f20d44508fe",
  "bitmaps.js": "89c6efbe09575a909f350d2417a1df6b2ef9328f915d3d1245d65c414c35facc",
  "texts.js": "d763ad57425f348cac084b4e4396213c1264d701a52bfaf0b4688bfe0535e1f5",
  "store.js": "2d8bcb1666e02baa6c4eace7d9f7a56621dfa3498433be7f6071e67a13f59a83",
  "sound.js": "7a2297d3050e2313fb27bc614f000f75251213aaf78bf30c32ac4815d9e04fa5",
  "manifest.webmanifest": "5ca737f17904e7a6a414cea66f00eb97a51213dfd82931417fe7202d281d7a72",
  "icons/icon-180.png": "3ce224d2f8574b0019ef3a6b8aad9826d73b3870cd8e0634d206362b4026c742",
  "icons/icon-192.png": "fe98afacae667069adca3438e208b6a4ab89c8242886844714fd74766e0c7a3d",
  "icons/icon-512.png": "44d6a2356a79eb33519a40fe8a1d467f55b43db820ffd410f7e14948cda9f6e8",
  "icons/icon-maskable-512.png": "d2c1445ae7b1739111984c9148e1c73d9e3bcc8e38c7a7a631c770af996176d3",
};

// On install: fetch every file afresh, past the browser's own cache, and check
// every answer before anything is kept. Only when every one is right is the
// cache opened and filled, and the new version takes over at once. When one is
// not, the promise is refused: the install fails, and the browser keeps the
// worker it had, with its whole copy. When the phone's storage refuses a file
// part-way, the install fails too: the copy begun under the new name is never
// served, the next install fills it whole, and the next version's clean-up
// deletes it. It is not deleted here, as with an unchanged VERSION it would be
// the copy in use.
self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.all(FILES.map(fetchChecked))
      .then((answers) => caches.open(CACHE)
        .then((cache) => Promise.all(answers.map(([request, response]) => cache.put(request, response)))))
      .then(() => self.skipWaiting()),
  );
});

// Fetches one file and gives back its request and a copy of its answer, taken
// before the answer's bytes were read, or refuses with one plain line that
// names the file: an answer that is not ok, that was sent on elsewhere, or
// whose bytes do not give the digest written for the file.
async function fetchChecked(file) {
  const request = new Request(file, { cache: "reload" });
  const response = await fetch(request).catch(() => {
    throw refused(file, "did not come");
  });
  if (!response.ok) throw refused(file, `came back ${response.status}`);
  if (response.redirected) throw refused(file, "was sent on elsewhere");
  const copy = response.clone();
  const bytes = await response.arrayBuffer().catch(() => {
    throw refused(file, "did not come whole");
  });
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  if (hex(digest) !== DIGESTS[file === "./" ? "index.html" : file]) throw refused(file, "is not the file of this version");
  return [request, copy];
}

function refused(file, why) {
  return new Error(`Mahjong Three ${VERSION} is not kept: ${file} ${why}. The game plays on as it was, and a later start tries again.`);
}

function hex(buffer) {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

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
