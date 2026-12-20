const CACHE = "sg-natation-v2";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add("./"))); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("sg-natation-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("./"))));
});
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {}; }
  const o = { body: String(d.b || ""), tag: String(d.tag || "sg"), icon: "../assets/icons/v2/natation-192.png", data: { u: String(d.u || "./") } };
  if (d.stop) o.actions = [{ action: "stop", title: String(d.stop) }];
  e.waitUntil(self.registration.showNotification(String(d.t || "SportsGroup"), o));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  let url;
  try { url = new URL((e.notification.data && e.notification.data.u) || "./", self.registration.scope); } catch (_) { url = new URL("./", self.registration.scope); }
  if (url.origin !== self.location.origin) url = new URL("./", self.registration.scope);
  if (e.action === "stop") url.searchParams.set("push", "nonudge");
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => new URL(c.url).pathname === url.pathname);
    if (w && w.navigate) return w.focus().then(() => w.navigate(url.href)).catch(() => self.clients.openWindow(url.href));
    return self.clients.openWindow(url.href);
  }));
});
