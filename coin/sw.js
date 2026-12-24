// 코인 라운지 서비스 워커: 앱 파일만 캐시한다. 시세 요청은 건드리지 않는다.
const CACHE = "coin-202612242004";
const FILES = ["./", "./app.js?v=202612242004", "./app.css?v=202612242004", "./theme.js", "./icon-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("coin-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put("./", c)); } return r; }).catch(() => caches.match("./")));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok && u.pathname.includes("/icons/")) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })));
});
// 서버가 보낸 가격 알림 (폰이 잠겨 있어도 온다)
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  // 앱이 열려 있으면 말로 읽을 수 있게 알려 준다
  const tell = self.clients.matchAll({ type: "window" }).then((cs) => { const c = cs.find((x) => x.visibilityState === "visible") || cs[0]; if (c) c.postMessage({ t: "push", title: d.title || "", body: d.body || "", tag: d.tag || "" }); }).catch(() => {});
  e.waitUntil(Promise.all([tell, self.registration.showNotification(d.title || "가격 알림", { body: d.body || "", tag: d.tag || "price", renotify: true, icon: "./icon-192.png", badge: "./icon-192.png" })]));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow("./"))));
});
