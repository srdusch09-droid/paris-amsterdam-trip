// Minimal offline app-shell cache. Trip data itself lives in localStorage
// (and later Supabase), not in this cache — this only makes the UI itself
// load instantly / work with a flaky connection.
const CACHE = "trip-app-shell-v10";
const SHELL = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/app.js",
  "./js/data.js",
  "./js/storage.js",
  "./js/render.js",
  "./js/modal.js",
  "./js/maps.js",
  "./js/geocode.js",
  "./js/auth.js",
  "./js/auth-ui.js",
  "./js/supabaseClient.js",
  "./js/googleClient.js",
  "./js/sheetsImport.js",
  "./js/calendarSync.js",
  "./js/google-ui.js",
  "./manifest.json",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ||
        fetch(event.request)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
            return res;
          })
          .catch(() => cached)
    )
  );
});
