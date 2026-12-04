// Keeps the demo's code and pictures on the device, so it opens at once the
// next time: it starts working on the second visit. Video and audio always come from the network. A new build gets a
// new version and replaces everything kept before.
const VERSION = "__VERSION__";
const HOME = new URL("./", self.location).href;
const KEEP =
  /\/(assets|media|brand)\/.+\.(js|css|woff2|webp|png|jpg|svg)$|\/favicon\.svg$/;

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.add(new Request(HOME, { cache: "reload" }))),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) => name !== VERSION && name.startsWith("podcast-demo-"),
            )
            .map((name) => caches.delete(name)),
        ),
      ),
  );
});

// The page comes from the network, so a new build shows at once; without a
// connection it comes from the device.
async function page() {
  const cache = await caches.open(VERSION);
  try {
    const fresh = await fetch(HOME, { cache: "no-cache" });
    if (fresh.ok) await cache.put(HOME, fresh.clone());
    return fresh;
  } catch {
    return (await cache.match(HOME)) ?? Response.error();
  }
}

async function file(request) {
  const cache = await caches.open(VERSION);
  const kept = await cache.match(request.url);
  if (kept) return kept;
  const fresh = await fetch(request);
  if (fresh.status === 200) await cache.put(request.url, fresh.clone());
  return fresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(HOME)) return;
  if (request.mode === "navigate") event.respondWith(page());
  else if (KEEP.test(new URL(request.url).pathname))
    event.respondWith(file(request));
});
