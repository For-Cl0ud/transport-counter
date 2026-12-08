
// ======================================
// 1. НАСТРОЙКИ КЕША
// ======================================

const CACHE_PREFIX = "transport-counter:" +
    self.registration.scope + ":";

const CACHE_NAME = CACHE_PREFIX + "v1";

const APP_FILES = [
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];


// ======================================
// 2. УСТАНОВКА SERVICE WORKER
// ======================================

self.addEventListener("install", function(event) {

    event.waitUntil(

        caches.open(CACHE_NAME)
            .then(function(cache) {

                return cache.addAll(APP_FILES);

            })

    );

});


// ======================================
// 3. АКТИВАЦИЯ
// ======================================

self.addEventListener("activate", function(event) {

    event.waitUntil(

        caches.keys().then(function(cacheNames) {

            return Promise.all(

                cacheNames
                    .filter(function(cacheName) {

                        return cacheName.startsWith(CACHE_PREFIX)
                            && cacheName !== CACHE_NAME;

                    })
                    .map(function(cacheName) {

                        return caches.delete(cacheName);

                    })

            );

        }).then(function() {

            return self.clients.claim();

        })

    );

});


// ======================================
// 4. ОБРАБОТКА СЕТЕВЫХ ЗАПРОСОВ
// ======================================

self.addEventListener("fetch", function(event) {

    if (event.request.method !== "GET") {
        return;
    }

    const requestUrl = new URL(event.request.url);

    const scopeUrl = new URL(self.registration.scope);

    if (requestUrl.origin !== scopeUrl.origin) {
        return;
    }

    requestUrl.search = "";

    // При открытии главной папки
    // используем index.html

    if (requestUrl.href === scopeUrl.href) {

        requestUrl.href = new URL(
            "./index.html",
            scopeUrl
        ).href;

    }

    // Проверяем, относится ли файл
    // к нашему приложению

    const isAppFile = APP_FILES.some(function(file) {

        return new URL(file, scopeUrl).href
            === requestUrl.href;

    });

    if (!isAppFile) {
        return;
    }

    // Сначала ищем файл в кеше

    event.respondWith(

        caches.open(CACHE_NAME)
            .then(function(cache) {

                return cache.match(requestUrl.href);

            })
            .then(function(cachedResponse) {

                if (cachedResponse) {

                    return cachedResponse;

                }

                return fetch(event.request);

            })

    );

});
