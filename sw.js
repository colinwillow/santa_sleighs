// ALWAYS THE NEWEST VERSION, and only what has changed is loaded again. (Registered by fresh.js, only on github.io.)
// GitHub tells a phone to keep every file for ten minutes, and calls every file new after each upload, changed or not. So every upload writes files.json: each file with the fingerprint of its content (tools/fingerprints.mjs, .github/workflows/site.yml).
// Opening a page asks for files.json first (never from storage). A file whose fingerprint is here already comes from the phone, all others from the net, and are kept only if their content really has that fingerprint.
// No files.json, no net, anything odd: the phone loads as it always did. To switch it all off: remove files.json from the upload.
// PACKS (tools/packs.mjs): the start page says { packs: 1 } (pieces/corner/title/guard.js) and its 900 files come in four pieces. A file is handed out as soon as its part of the pack has come. The pack stays on the phone; after a new version the few files that changed come one by one, and only when many changed the pack comes again.
const STORE = 'files', PACKED = 'packs', LIST = new URL('files.json', self.registration.scope).href, HOME = new URL(self.registration.scope).pathname, SKIP = /\.(webm|mov)$/i, FILM = /^images\/load\/[^/]+\.mp4$/, WAIT = 3000, SLOW = 12000, FEW = 40;
const TYPE = { js: 'text/javascript', json: 'application/json', html: 'text/html; charset=utf-8', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg', css: 'text/css', svg: 'image/svg+xml' }, type = p => TYPE[p.split('.').pop()] || 'application/octet-stream';
let list = null, asking = null;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { asking ||= ask().finally(() => asking = null); e.waitUntil(self.clients.claim()); });
const key = (p, h) => new URL(HOME + p, self.location.origin).href + '?h=' + h;
async function kept() { if (list) return list; const r = await (await caches.open(STORE)).match(LIST); return list = r ? await r.json() : null; }
async function ask() {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), WAIT);
  try {
    const r = await fetch(LIST + '?t=' + Date.now(), { cache: 'no-store', signal: stop.signal }); if (r.status === 404) { list = null; await caches.delete(STORE); await caches.delete(PACKED); return; } if (!r.ok) return;
    const n = await r.json(), old = await kept(); if (!n.files) return; const c = await caches.open(STORE);
    if (!old || old.version !== n.version) { await c.put(LIST, new Response(JSON.stringify(n), { headers: { 'content-type': 'application/json' } })); list = n; tidy(n); }
  } catch (e) {} finally { clearTimeout(t); }
}
// what no version needs any more
async function tidy(n) { try { const c = await caches.open(STORE); for (const q of await c.keys()) { const u = new URL(q.url), h = u.searchParams.get('h'); if (h && n.files[decodeURIComponent(u.pathname.slice(HOME.length))] !== h) await c.delete(q); } } catch (e) {} }

// ---- the packs. here: fingerprint -> { P, at, n }; P = { name, bytes, got, wait, bad }
const here = new Map(), own = {}; let shelf = null, rest = 0;
const at = name => new URL(HOME + 'packs/' + name, self.location.origin).href;
function enter(P, files) { let o = 0; for (const [h, n] of files) { if (!here.has(h) || here.get(h).P.bad) here.set(h, { P, at: o, n }); o += n; } }
// what is on the phone already, only its list of contents; the bytes come with the first file asked for
const stock = () => shelf ||= (async () => { try { const c = await caches.open(PACKED); for (const k of ['code', 'hero', 'town', 'sound', 'ring', 'round']) { const r = await c.match(at(k + '.json')); if (!r) continue; const files = await r.json(), P = own[k] = { name: k, files, bytes: null, got: 0, wait: [], cold: 1 }; enter(P, files); } } catch (e) {} })();
function wake(P) { return P.waking ||= (async () => { try { const b = await (await (await caches.open(PACKED)).match(at(P.name))).arrayBuffer(); P.bytes = new Uint8Array(b); P.got = b.byteLength; P.cold = 0; if (P.got !== P.files.reduce((a, f) => a + f[1], 0)) throw 0; } catch (e) { P.bad = 1; } })(); }
function until(P, n) { return P.bad ? Promise.reject() : P.got >= n ? Promise.resolve() : new Promise((ok, no) => P.wait.push({ n, ok, no })); }
function came(P) { P.wait = P.wait.filter(w => P.got < w.n || (w.ok(), false)); }
// one pack from the net, taken apart while it comes; nothing for SLOW ms = given up, its files come one by one
async function bring(name, p, L, tell) {
  const files = p.files.map(([f, n]) => [L.files[f], n]), P = { name, files, bytes: new Uint8Array(p.raw), got: 0, wait: [] }, stop = new AbortController(); let dog, zip = 0; const fed = () => { clearTimeout(dog); dog = setTimeout(() => stop.abort(), SLOW); };
  enter(P, files); fed();
  try {
    const r = await fetch(new URL(p.f, self.registration.scope), { signal: stop.signal }); if (r.status !== 200 || !r.body) throw 0;
    const R = r.body.pipeThrough(new TransformStream({ transform(b, c) { fed(); zip += b.byteLength; tell(name, zip); c.enqueue(b); } })).pipeThrough(new DecompressionStream('gzip')).getReader();
    for (;;) { const { done, value } = await R.read(); if (done) break; P.bytes.set(value, P.got); P.got += value.length; came(P); }
    if (P.got !== p.raw) throw 0; own[name] = P;
    const d = [...new Uint8Array(await crypto.subtle.digest('SHA-1', P.bytes))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
    if (p.f.includes(d)) { const c = await caches.open(PACKED); await c.delete(at(name + '.json')); await c.put(at(name), new Response(P.bytes)); await c.put(at(name + '.json'), new Response(JSON.stringify(files))); let o = 0; for (const [h, n] of files) { here.set(h, { P, at: o, n }); o += n; } }
  } catch (e) { if (P.got !== p.raw) { P.bad = 1; tell(name, p.zip); for (const w of P.wait) w.no(); P.wait = []; } } finally { clearTimeout(dog); }
}
// { packs: 1 } from the start page: answers { ready, js: the modules in it } as soon as files can be asked for, then { got, all } in bytes and { code } once the code is there
// { packs: 'town' } from street.html?town=3 (pieces/town/packs.js): the same and `ring` with them; { packs: 'lap' }: `round`, once the town stands. Both are in files.json under `more`, so nobody else ever gets them
let bringing = null;
self.addEventListener('message', e => {
  if (!e.data?.packs) return; const port = e.ports[0];
  e.waitUntil((async () => {
    try { if (asking) await asking; const L = await kept(); await stock(); const ask5 = e.data.packs, pool = ask5 === 'lap' ? { round: L?.more?.round } : ask5 === 'town' && L?.more?.ring ? { ...L.packs, ring: L.more.ring } : L?.packs; if (ask5 === 'lap' && !pool.round) return port?.postMessage({ ready: 1 }); /* the start's own are still coming: those first */ while (bringing && ask5 !== 1) { const B = await bringing; if (B.pool === ask5) break; await B.done; } if (!L?.packs || typeof DecompressionStream === 'undefined') return port?.postMessage({ ready: 1 });
      bringing ||= (async () => {
        const c = await caches.open(STORE), single = new Set((await c.keys()).map(q => new URL(q.url).searchParams.get('h'))), need = [];
        for (const k in pool) { const p = pool[k], gone = p.files.filter(([f]) => { const h = L.files[f]; return !here.has(h) && !(own[k] && single.has(h)); }); if (gone.length > FEW || gone.reduce((a, f) => a + f[1], 0) > p.raw / 3) need.push(k); }
        const got = {}, all = need.reduce((a, k) => a + pool[k].zip, 0), S = { pool: ask5, need, all, says: [] }; let last = 0; const tell = (k, n) => { got[k] = n; const s = Object.values(got).reduce((a, b) => a + b, 0); if (s < all && s - last < 60000) return; last = s; for (const q of S.says) q({ got: s, all }); };
        // the code first by itself, then the rest side by side
        const go = k => bring(k, pool[k], L, tell); S.done = need[0] === 'code' ? (async () => { const a = go('code'), others = need.slice(1).map(k => { const p = pool[k], files = p.files.map(([f, n]) => [L.files[f], n]); return [k, files]; }); S.later = new Set(others.flatMap(o => o[1].map(f => f[0]))); await a; S.coded = 1; for (const q of S.says) q({ code: 1 }); const z = Promise.all(need.slice(1).map(go)); S.later = null; S.open?.(); await z; })() : Promise.all(need.map(go));
        S.opened = new Promise(k => S.open = k); return S; })();
      const S = await bringing; S.says.push(m => port?.postMessage(m)); port?.postMessage({ ready: 1, all: S.all, code: S.need[0] !== 'code' || S.coded, js: [...(L.packs.code?.files || []), ...(ask5 === 'town' && L.more?.ring?.files || [])].map(f => f[0]).filter(f => f.endsWith('.js')) }); await S.done; bringing = null;
    } catch (x) { bringing = null; port?.postMessage({ ready: 1 }); }
  })());
});
async function unpacked(h, p) {
  await stock(); const S = bringing && await bringing; if (S?.later?.has(h) && !here.has(h)) await S.opened;
  const E = here.get(h); if (!E || E.P.bad) return null; try { if (E.P.cold) await wake(E.P); await until(E.P, E.at + E.n); } catch (x) { return null; } if (!E.P.bytes) return null;
  // the bytes leave the memory again when nobody has asked for a while
  clearTimeout(rest); rest = setTimeout(() => { for (const k in own) if (!own[k].wait.length && own[k].got) { const P = own[k]; caches.open(PACKED).then(c => c.match(at(k + '.json'))).then(r => { if (r && own[k] === P) { P.bytes = null; P.waking = null; P.cold = 1; } }); } }, 45000);
  return new Response(E.P.bytes.slice(E.at, E.at + E.n), { status: 200, headers: { 'content-type': type(p) } });
}
// a request that gets no answer is asked again once, then it has failed: whoever waits for it must be able to go on
async function net(q, o) { for (let i = 0; ; i++) { const stop = new AbortController(), t = setTimeout(() => stop.abort(), SLOW); try { const r = await fetch(q, { ...o, signal: stop.signal }), b = await r.arrayBuffer(); return { r, b }; } catch (x) { if (i) throw x; } finally { clearTimeout(t); } } }
async function plain(q) { if (q.mode === 'navigate') return fetch(q); const { r, b } = await net(q.url, { cache: q.cache }); return new Response(r.status === 204 ? null : b, { status: r.status, headers: r.headers.get('content-type') ? { 'content-type': r.headers.get('content-type') } : {} }); }
async function get(e, p) {
  const h = list?.files[p]; if (!h) return plain(e.request); let c = null, k = key(encodeURI(p), h);
  try { const r = await unpacked(h, p); if (r) return r; } catch (x) {}
  try { c = await caches.open(STORE); const r = await c.match(k); if (r) return r; } catch (x) {}
  let r, b; try { ({ r, b } = await net(k, { cache: 'no-cache' })); } catch (x) { return plain(e.request); } if (r.status !== 200) return plain(e.request);
  const out = () => new Response(b, { status: 200, headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream' } });
  try { const d = [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12); if (d === h && c) e.waitUntil(c.put(k, out()).catch(() => {})); } catch (x) {}
  return out();
}
// the films of the loading screen: fetched whole and stored by the page itself (pieces/corner/title/film.js), handed out from here. Not here yet: straight from the net, as it comes. A film asked for in ranges never passes through here
async function film(e, p) { const h = list?.files[p]; try { const r = h && await (await caches.open(STORE)).match(key(encodeURI(p), h)); if (r) return r; } catch (x) {} return fetch(e.request); }
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(HOME) || q.headers.has('range') || SKIP.test(u.pathname) || q.cache === 'no-store') return;
  let p; try { p = decodeURIComponent(u.pathname.slice(HOME.length)); } catch (x) { return; } if (p === '' || p.endsWith('/')) p += 'index.html'; if (/^(v1|before|packs)\//.test(p) || p === 'files.json' || p === 'sw.js' || /\.mp4$/i.test(p) && !FILM.test(p)) return;
  e.respondWith((async () => { if (q.mode === 'navigate') { await (asking ||= ask().finally(() => asking = null)); } else if (asking) await asking; await kept().catch(() => {}); return FILM.test(p) ? film(e, p) : get(e, p); })());
});
