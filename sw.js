/* Minimal service worker — PWA groundwork only.
   Caches the core app shell (index.html) and the self-hosted font files
   under assets/fonts/ (Amiri, Cairo, Inter, Fraunces — see
   chore_self_host_fonts_scope.md). Everything else passes through to the
   network untouched. v3: the fonts moved from Google Fonts to same-origin
   files, so activating v3 also deletes v2's cached copies of Google's.
   v4 (M29.1f): a language file, lang/<code>.js, is kept too, once the
   learner's language has loaded it, so a chosen language works offline.
   It is network-first, like index.html: a language file is rebuilt with
   the app's content, and must match the index.html it was built with. */
const CACHE_NAME = "learn-arabic-v4";
const CORE_ASSETS = ["./", "./index.html"];
const FONT_DIR = "/assets/fonts/";
const LANG_DIR = "/lang/";

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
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
    const url = new URL(event.request.url);
    const isCoreAsset = event.request.mode === "navigate" || url.pathname.endsWith("/index.html");
    const isFont = url.origin === self.location.origin && url.pathname.includes(FONT_DIR);
    const isLang = url.origin === self.location.origin && url.pathname.includes(LANG_DIR) && url.pathname.endsWith(".js");
    if (!isCoreAsset && !isFont && !isLang) return; // let everything else (unhandled) hit the network normally

    if (isCoreAsset || isLang) {
        // Network-first: the app shell changes on every deploy, but this SW
        // script often doesn't, so browsers have no other signal to fetch a
        // fresh copy. Always try the network; fall back to cache only offline.
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                    }
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    // Font files never change in place (a new font gets a new path), so
    // cache-first is safe and saves a round trip.
    event.respondWith(
        caches.match(event.request).then((cached) => {
            if (cached) return cached;
            return fetch(event.request).then((response) => {
                if (response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                }
                return response;
            });
        })
    );
});
