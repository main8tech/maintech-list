// 메인텍 통합 조회 PWA Service Worker (네트워크 우선, data.enc는 항상 최신 조회)
const CACHE_NAME = 'maintech-ext-v1';
const STATIC_ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = req.url || '';
    // 암호화 데이터(data.enc)는 항상 네트워크에서 최신본 직접 조회
    if (url.includes('data.enc')) {
        event.respondWith(fetch(req, { cache: 'no-store' }));
        return;
    }
    // 기본 앱 파일은 네트워크 우선, 오프라인 시 캐시 폴백
    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res && res.ok && url.startsWith(self.location.origin)) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
                }
                return res;
            })
            .catch(() => caches.match(req))
    );
});
