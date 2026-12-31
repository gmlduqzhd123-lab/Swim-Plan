// 앱 화면 파일만 저장한다. 명단·지출·동기화 자료(api.github.com)는 절대 저장하지 않는다.
// 같은 주소의 다른 앱과 저장 공간을 함께 쓰므로 이 앱의 저장본(swim-plan-v…)만 지운다.
const CACHE = 'swim-plan-v1';
const CACHE_PREFIX = 'swim-plan-v';
const CORE = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'];
const CORE_URLS = CORE.map(p => new URL(p, self.registration.scope).href);
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, url = req.url.split(/[?#]/)[0].replace(/index\.html$/, '');
  if (req.method !== 'GET' || !CORE_URLS.includes(url)) return;
  // 새 버전이 먼저 보이도록 인터넷을 우선하고, 끊겼을 때만 저장본을 쓴다.
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url, copy))); }
    return res;
  }).catch(() => caches.open(CACHE).then(c => c.match(url)).then(hit => hit || Response.error())));
});
