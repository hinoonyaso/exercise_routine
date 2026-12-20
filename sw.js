/* 오프라인 지원 + 알림 클릭 처리 */
const CACHE = "cal-v2";
const CORE = ["./", "index.html", "manifest.webmanifest", "assets/style.css", "assets/data.js", "assets/photos.js",
  "assets/anim.js", "assets/app.js", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// 같은 출처 요청: 캐시를 먼저 보여주고 뒤에서 새 버전으로 갱신 (stale-while-revalidate)
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  if (!same && !url.hostname.endsWith("jsdelivr.net")) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone()); return res; })
      .catch(() => hit || (req.mode === "navigate" ? c.match("index.html") : undefined));
    return hit || net;
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || "./#timer";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const w of list) { if ("focus" in w) { w.navigate && w.navigate(target); return w.focus(); } }
    return self.clients.openWindow(target);
  }));
});
