const CACHE_NAME = "smartscan-ai-v6";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];

// Install service worker
self.addEventListener("install", (event) => {

    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {

            for (const file of FILES_TO_CACHE) {
                try {
                    await cache.add(file);
                } catch (error) {
                    console.log("Could not cache:", file);
                }
            }

        })
    );

    self.skipWaiting();
});

// Activate service worker
self.addEventListener("activate", (event) => {

    event.waitUntil(
        (async () => {

            const cacheNames = await caches.keys();

            await Promise.all(
                cacheNames
                    .filter(name => name.startsWith("smartscan-ai-") && name !== CACHE_NAME)
                    .map(name => caches.delete(name))
            );

            await self.clients.claim();

        })()
    );
});

// Handle requests
// Handle requests
self.addEventListener("fetch", (event) => {

    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    const allowedOrigins = [
        self.location.origin,
        "https://cdn.jsdelivr.net",
        "https://storage.googleapis.com"
    ];

    if (!allowedOrigins.includes(url.origin)) return;

    event.respondWith(
        (async () => {

            try {

                const response = await fetch(event.request);

                if (response.ok || response.type === "opaque") {

                    const cache = await caches.open(CACHE_NAME);

                    await cache.put(
                        event.request,
                        response.clone()
                    );

                }

                return response;

            } catch (error) {

                const cachedResponse =
                    await caches.match(event.request);

                if (cachedResponse) {
                    return cachedResponse;
                }

                return new Response(
                    "Resource unavailable offline.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain"
                        }
                    }
                );

            }

        })()
    );

});