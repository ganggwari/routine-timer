// 루틴 타이머 서비스워커
// - 앱 파일(해시가 붙은 assets/*)은 캐시 우선: 한 번 받으면 오프라인에서도 열림
// - index.html(화면)과 routine.csv(내 루틴)는 네트워크 우선: 업데이트와 루틴 수정이 바로 반영됨, 오프라인이면 캐시 사용
const CACHE = 'routine-timer-v1'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './favicon.svg']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

const networkFirst = async (req) => {
  const cache = await caches.open(CACHE)
  try {
    const res = await fetch(req, { cache: 'no-store' })
    if (res.ok) cache.put(req, res.clone())
    return res
  } catch (err) {
    const hit = (await cache.match(req)) || (req.mode === 'navigate' ? await cache.match('./index.html') : undefined)
    if (hit) return hit
    throw err
  }
}

const cacheFirst = async (req) => {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(req)
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok) cache.put(req, res.clone())
  return res
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return
  if (req.mode === 'navigate' || url.pathname.endsWith('/routine.csv') || url.pathname.endsWith('/index.html')) e.respondWith(networkFirst(req))
  else e.respondWith(cacheFirst(req))
})
