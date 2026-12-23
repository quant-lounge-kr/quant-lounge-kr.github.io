// MONO 가계부 서비스 워커: 앱 파일만 캐시해서 인터넷 없이 열리게 해요. 기록은 다루지 않아요.
const CACHE = "mono-202612120305";
const FILES = ["./","./app.js?v=202612120305","./app.css?v=202612120305","./tw.css?v=202612120305","./app.css","./app.js","./c-D4SFVASX.js","./c-NCF2OEHO.js","./icon-180.png","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./manifest.json","./theme.js","./tw.css"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("mono-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put("./", cp)); } return r; }).catch(() => caches.match("./", { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }))));
});
