// 离线缓存：打开过一次就能离线用。版本号取自注册时的 sw.js?v=，以 index.html 里的 VERSION 为准。
const V = new URL(location.href).searchParams.get('v') || '0';
const C = 'daka-' + V;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('daka-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; });
    const cached = await c.match(r, { ignoreSearch: true });
    if (!cached) return net;
    // 有缓存时：网络3秒内回来就用网络的（拿到新版），否则先用缓存，网络回来后在后台更新缓存
    return Promise.race([net.catch(() => cached), new Promise(ok => setTimeout(() => ok(cached), 3000))]);
  })());
});
