// Guarda una copia de la app para abrirla sin internet. No guarda tus registros.
const V = "finanzas-9";
const F = ["./","index.html","styles.css","config.js","app.js","lib/firebase-app-compat.js","lib/firebase-auth-compat.js","lib/firebase-firestore-compat.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","lib/inter.woff2","lib/react.production.min.js","lib/react-dom.production.min.js","lib/prop-types.min.js","lib/Recharts.js"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(F))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("finanzas-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => { if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, {ignoreSearch:true}).then(r => r || (e.request.mode === "navigate" ? caches.match("./") : Response.error())))); });
// recordatorios: los envia el robot de GitHub, sin valores ni nombres
self.addEventListener("push", e => { let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(String(d.titulo || "Tienes pendientes"), {body:String(d.texto || "Toca para revisar."), icon:"icon-192.png", tag:"finanzas", renotify:true})); });
self.addEventListener("notificationclick", e => { e.notification.close();
  e.waitUntil(self.clients.matchAll({type:"window", includeUncontrolled:true}).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow("./"); })); });
