// ALWAYS THE NEWEST VERSION, and only what has changed is loaded again. (Registered by fresh.js, only on github.io.)
// GitHub tells a phone to keep every file for ten minutes, and calls every file new after each upload, changed or not. So every upload writes files.json: each file with the fingerprint of its content (tools/fingerprints.mjs, .github/workflows/site.yml).
// Opening a page asks for files.json first (never from storage). A file whose fingerprint is here already comes from the phone, all others from the net, and are kept only if their content really has that fingerprint.
// No files.json, no net, anything odd: the phone loads as it always did. To switch it all off: remove files.json from the upload.
const STORE = 'files', LIST = new URL('files.json', self.registration.scope).href, HOME = new URL(self.registration.scope).pathname, SKIP = /\.(mp4|webm|mov)$/i, WAIT = 3000;
let list = null, asking = null;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const key = (p, h) => new URL(HOME + p, self.location.origin).href + '?h=' + h;
async function kept() { if (list) return list; const r = await (await caches.open(STORE)).match(LIST); return list = r ? await r.json() : null; }
async function ask() {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), WAIT);
  try {
    const r = await fetch(LIST + '?t=' + Date.now(), { cache: 'no-store', signal: stop.signal }); if (r.status === 404) { list = null; await caches.delete(STORE); return; } if (!r.ok) return;
    const n = await r.json(), old = await kept(); if (!n.files) return; const c = await caches.open(STORE);
    if (!old || old.version !== n.version) { await c.put(LIST, new Response(JSON.stringify(n), { headers: { 'content-type': 'application/json' } })); list = n; tidy(n); }
  } catch (e) {} finally { clearTimeout(t); }
}
// what no version needs any more
async function tidy(n) { try { const c = await caches.open(STORE); for (const q of await c.keys()) { const u = new URL(q.url), h = u.searchParams.get('h'); if (h && n.files[decodeURIComponent(u.pathname.slice(HOME.length))] !== h) await c.delete(q); } } catch (e) {} }
async function get(e, p) {
  const h = list?.files[p]; if (!h) return fetch(e.request); let c = null, k = key(encodeURI(p), h);
  try { c = await caches.open(STORE); const r = await c.match(k); if (r) return r; } catch (x) {}
  let r; try { r = await fetch(k, { cache: 'no-cache' }); } catch (x) { return fetch(e.request); } if (r.status !== 200) return fetch(e.request);
  const b = await r.arrayBuffer(), out = () => new Response(b, { status: 200, headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream' } });
  try { const d = [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12); if (d === h && c) e.waitUntil(c.put(k, out()).catch(() => {})); } catch (x) {}
  return out();
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(HOME) || q.headers.has('range') || SKIP.test(u.pathname) || q.cache === 'no-store') return;
  let p; try { p = decodeURIComponent(u.pathname.slice(HOME.length)); } catch (x) { return; } if (p === '' || p.endsWith('/')) p += 'index.html'; if (/^(v1|before)\//.test(p) || p === 'files.json' || p === 'sw.js') return;
  e.respondWith((async () => { if (q.mode === 'navigate') { await (asking ||= ask().finally(() => asking = null)); } else if (asking) await asking; await kept().catch(() => {}); return get(e, p); })());
});
