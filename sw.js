const CACHE_NAME = "jero-hub-v17";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./data/links.json",
  "./data/projects.json",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/treino/A_ex1.jpg",
  "./assets/treino/A_ex2.jpg",
  "./assets/treino/A_ex3.jpg",
  "./assets/treino/B_ex1.jpg",
  "./assets/treino/B_ex2.jpg",
  "./assets/treino/B_ex3.jpg",
  "./assets/treino/Guia_Micro_Treino_Halteres_Fase1.pdf"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/local/") || url.pathname.startsWith("/checklist") || url.pathname.startsWith("/hq/")) return;

  // Network-first for HTML/JSON/JS so updates appear fast, with offline cache fallback
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
