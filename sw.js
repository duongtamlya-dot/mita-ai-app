// MiTa service worker: mở được ứng dụng khi mất mạng (giao diện + mã), dữ liệu đã nằm trong IndexedDB.
// - Trang (navigation): ưu tiên mạng để luôn có bản mới; mất mạng thì dùng bản đã lưu.
// - Tệp trong /assets/ (tên có mã băm, không bao giờ đổi nội dung): lưu một lần, dùng lại.
// - Không đụng tới yêu cầu tới Supabase, huggingface hay bất kỳ máy chủ nào khác.
const CACHE = 'mita-shell-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('mita-shell-')) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(e.request);
        const c = await caches.open(CACHE); await c.put(e.request, res.clone());
        return res;
      } catch {
        return (await caches.match(e.request)) || (await caches.match(new URL('./', self.registration.scope).href)) || Response.error();
      }
    })());
    return;
  }
  if (url.pathname.includes('/assets/') || /\.(png|svg|webmanifest)$/.test(url.pathname)) {
    e.respondWith((async () => {
      const hit = await caches.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) { const c = await caches.open(CACHE); await c.put(e.request, res.clone()); }
      return res;
    })());
  }
});
