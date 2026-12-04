/* SantéZig — service worker : fonctionnement hors ligne.
   - Fichiers de l'application : cache d'abord, mise à jour en arrière-plan.
   - Appels /api : réseau uniquement (jamais mis en cache : données de santé). */
const VERSION = "santezig-v5.0.0";
const IMAGES = "santezig-images-v1";
const ASSETS = [
  "./", "./index.html", "./manifest.webmanifest",
  "./assets/css/main.css",
  "./assets/js/app.js", "./assets/js/config.js",
  "./assets/js/core/dom.js", "./assets/js/core/i18n.js", "./assets/js/core/store.js", "./assets/js/core/triage.js",
  "./assets/js/core/data.js", "./assets/js/core/voice.js", "./assets/js/core/sync.js", "./assets/js/core/audio-db.js",
  "./assets/js/core/i18n-wo.js", "./assets/js/core/wolof.js", "./assets/js/core/wav.js", "./assets/js/core/voice-server.js",
  "./assets/js/ui/toast.js", "./assets/js/ui/charts.js", "./assets/js/ui/palette.js",
  "./assets/js/views/home.js", "./assets/js/views/intake.js", "./assets/js/views/queue.js", "./assets/js/views/stats.js", "./assets/js/views/display.js",
  "./assets/fonts/figtree-latin-wght-normal.woff2", "./assets/fonts/figtree-latin-ext-wght-normal.woff2",
  "./assets/icons/icon.svg", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png", "./assets/icons/maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== IMAGES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Photos (Pexels) : mises en cache au premier affichage pour rester visibles hors ligne.
  if (request.method === "GET" && url.hostname === "images.pexels.com") {
    event.respondWith(
      caches.open(IMAGES).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        try { const res = await fetch(request); cache.put(request, res.clone()); return res; }
        catch { return Response.error(); }
      })
    );
    return;
  }
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;

  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      const network = fetch(request)
        .then((res) => { if (res.ok) cache.put(request, res.clone()); return res; })
        .catch(() => cached || (request.mode === "navigate" ? cache.match("./index.html") : Response.error()));
      return cached || network;
    })
  );
});
