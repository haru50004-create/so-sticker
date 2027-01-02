// The app opens without internet after the first visit.
// Pages and code: newest first, saved copy when offline. Large files that never change: saved copy first.
// Raise the number in C when a picture, voice, font or vendor file changes.
const C = 'so-sticker-1';
const CODE = ['./', 'album.js', 'app.css', 'app.js', 'cut.js', 'diary.js', 'icons.js', 'ma.js', 'money.js', 'months.js', 'sfx.js', 'store.js', 'swipe.js', 'words.js', 'manifest.webmanifest', 'manifest-ko.webmanifest'];
const FIXED = ['icon-192.png', 'icon-512.png', ...['wink', 'cheer', 'worried', 'angry', 'cry', 'flowers', 'eat', 'yawn'].map(n => `girl/${n}.webp`),
  ...['mali-latin-500', 'mali-latin-700', 'mali-vietnamese-500', 'mali-vietnamese-700', 'nunito-latin-600', 'nunito-latin-800', 'nunito-vietnamese-600', 'nunito-vietnamese-800'].map(n => `font/${n}-normal.woff2`),
];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll([...CODE, ...FIXED])).then(() => self.skipWaiting())));
// Other apps can share this address, so only this app's own old copies are removed.
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('so-sticker-') && k !== C).map(k => caches.delete(k))))
  // Recordings of the earlier character, a mother, are no longer used.
  .then(() => caches.open(C)).then(async c => { for (const r of await c.keys()) if (/\/voice\/[^/]+\.mp3$/.test(r.url)) await c.delete(r); })
  .then(() => self.clients.claim())));

// iPhone asks for sound in pieces and needs a 206 answer, also from the saved copy.
async function piece(req, res) {
  const r = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || ''); if (!r || res.status !== 200) return res;
  const b = await res.arrayBuffer(), from = +r[1], to = r[2] ? Math.min(+r[2], b.byteLength - 1) : b.byteLength - 1;
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${b.byteLength}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fixed = /\/(girl|voice|font|vendor)\/|\.png$/.test(u.pathname), key = u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(C);
    const net = async () => { const r = await fetch(key, fixed ? {} : { cache: 'no-cache' }); if (r.ok) await c.put(key, r.clone()); return r; };
    if (fixed) return piece(e.request, await c.match(key) || await net());
    try { return await net(); } catch { return await c.match(key) || (e.request.mode === 'navigate' ? c.match('./') : Response.error()); }
  })());
});
