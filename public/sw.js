// So it plays with no signal. The page itself always comes from the network when there is one, so nobody's left on an old
// build; everything it asks for is kept once it's been fetched. (Music's kept as it's heard: it's 40 MB, all told)
const KEPT = 'double-sided-1';
const here = (p) => new URL(p, self.registration.scope).href;

/** Keeps the page, and the code it wants, and lets go of the code that the last one wanted. */
async function keepPage(res) {
  const cache = await caches.open(KEPT), html = await res.clone().text();
  const wants = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => here(m[1]));
  if (!wants.length) return; // (not our page: a hotel's sign-in, say)
  for (const w of wants) if (!(await cache.match(w))) await cache.add(w);
  await cache.put(here('./'), res);
  for (const k of await cache.keys()) if (k.url.startsWith(here('assets/')) && !wants.includes(k.url)) await cache.delete(k);
}
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    await keepPage(await fetch(here('./'), { cache: 'no-cache' }));
    await (await caches.open(KEPT)).addAll(['cards.webp', 'heroes.webp', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png'].map(here));
  })());
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('double-sided-') && k !== KEPT) await caches.delete(k);
  await self.clients.claim();
})()));

async function page(e) {
  const old = await caches.match(here('./'), { cacheName: KEPT, ignoreVary: true });
  const fresh = fetch(here('./'), { cache: 'no-cache' }).then((r) => { if (r.ok) e.waitUntil(keepPage(r.clone()).catch(() => {})); return r; });
  if (!old) return fresh;
  // (One bar of signal's as bad as none: it gets four seconds)
  const slow = new Promise((r) => setTimeout(r, 4000, old));
  return Promise.race([fresh.then((r) => (r.ok ? r : old)).catch(() => old), slow]);
}
async function file(e) {
  const cache = await caches.open(KEPT), old = await cache.match(e.request, { ignoreSearch: true, ignoreVary: true });
  const get = () => fetch(e.request).then(async (r) => { if (r.status === 200) await cache.put(e.request, r.clone()); return r; });
  if (!old) return get();
  // Code's named after what's in it, and sound doesn't change; the pictures might have
  if (!/\/(assets|audio)\//.test(e.request.url)) e.waitUntil(get().catch(() => {}));
  return old;
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(e.request.mode === 'navigate' ? page(e) : file(e));
});
