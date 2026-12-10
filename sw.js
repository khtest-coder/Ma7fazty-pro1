const CACHE_NAME = 'mahfazati-pro-v2';
const APP_SHELL = [
    './', './index.html', './manifest.json', './icon.svg',
    'https://cdn.tailwindcss.com',
    'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) =>
            Promise.allSettled(
                APP_SHELL.map((url) => {
                    const request = url.startsWith('http')
                        ? new Request(url, { mode: 'no-cors' })
                        : new Request(url);
                    return cache.add(request).catch(() => {});
                })
            )
        ).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (!url.protocol.startsWith('http')) return;

    const isHTML = request.mode === 'navigate' || request.destination === 'document';
    if (isHTML) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(c => c.put(request, clone)).catch(() => {});
                    return response;
                })
                .catch(() => caches.match(request).then(c => c || caches.match('./index.html')))
        );
        return;
    }

    event.respondWith(
        caches.match(request).then((cached) => {
            if (cached) {
                fetch(request).then((response) => {
                    if (response && (response.status === 200 || response.type === 'opaque')) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(c => c.put(request, clone)).catch(() => {});
                    }
                }).catch(() => {});
                return cached;
            }
            return fetch(request).then((response) => {
                if (response && (response.status === 200 || response.type === 'opaque')) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(c => c.put(request, clone)).catch(() => {});
                }
                return response;
            }).catch(() => new Response('', { status: 503 }));
        })
    );
});