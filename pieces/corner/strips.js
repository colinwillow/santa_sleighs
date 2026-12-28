// A big picture for the graphics card, without a stop in the game. Reading it happens beside the game (a worker); while he plays it goes over in strips, one a frame, instead of 2000 x 2000 points in one go.
//   const t = await picture(url, { anisotropy: 4, type })      t = an ordinary three.js texture to look at, no flip, clamped
// Before the street stands (LOOK.play is false) nobody sees a stop: then in one go, that is quicker. A browser that lacks something gets it the old way.
import * as T from 'three';
// lean = a phone cannot hold the painted sheets all sharp (docs/MEMORY.md). Decided HERE and only here: every page loads this file before its first picture, the street as well as the pages of their own (assets/*/page.js). Pictures for looking at (?shot, robots) are always sharp; ?small=1 / ?small=0 by hand
const ASK = new URLSearchParams(location.search), LESS = !!window.LEAN && (ASK.has('small') ? ASK.get('small') !== '0' : !ASK.has('shot') && !navigator.webdriver);
export const LOOK = { r: null, play: false, soft: false, lean: LESS, calm: null, scene: null, cam: null };
const frame = () => new Promise(k => { let on = true; const go = () => { if (on) { on = false; k(); } }; requestAnimationFrame(go); setTimeout(go, 200); });
const WORK = `onmessage = async e => { const { id, src, step, fit } = e.data; try { const n = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, a = await fetch(src); if (!a.ok) throw a.status; let b = await createImageBitmap(await a.blob(), n), l = []; if (fit) { const k = Math.min(1, fit / Math.max(b.width, b.height)), c = await createImageBitmap(b, { ...n, resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: 'high' }); b.close(); b = c; } for (let y = 0; y < b.height; y += step) l.push(await createImageBitmap(b, 0, y, b.width, Math.min(step, b.height - y), n)); postMessage({ id, W: b.width, H: b.height, l }, l); b.close(); } catch (x) { postMessage({ id, bad: String(x) }); } }`;
let job = null, no = 0; const wait = new Map();
function ask(src, step, fit = 0) {
  if (!job) { job = new Worker(URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' }))); job.onmessage = e => { const k = wait.get(e.data.id); wait.delete(e.data.id); k?.(e.data); }; job.onerror = () => { for (const k of wait.values()) k({ bad: 1 }); wait.clear(); }; }
  return new Promise(k => { const id = ++no; wait.set(id, k); setTimeout(() => { if (wait.delete(id)) k({ bad: 'late' }); }, 20000); job.postMessage({ id, src, step, fit }); });
}
// for what is only nicer, not needed (sharpen): three frames apart, never in a fight, not while the camera turns (at most 3 s of waiting for that), and after everything somebody asked for
let asked = 0; const quiet = async () => { const t = performance.now(); for (let ok = 0; ;) { await frame(); const c = LOOK.calm?.() || 0; ok = c || asked ? 0 : ok + 1; if (ok > 2 || !asked && c === 1 && performance.now() - t > 3000) return; } };
// one picture after the other, or two would share a frame
let line = Promise.resolve();
// A picture that fails or never answers does not stop the game: flat paint in its place, and the picture itself as soon as it does come. Late = nothing at all has moved for 10 s behind the loading picture (title/guard.js), elsewhere 30 s
const paint = () => { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#8d8069'; x.fillRect(0, 0, 4, 4); return c; }, late = t0 => window.GUARD?.idle ? window.GUARD.idle() > 10 : performance.now() - t0 > 30000;
const load = (src, again) => new Promise((k, x) => { const i = new Image(); i.onload = () => i.decode ? i.decode().catch(() => {}).then(() => k(i)) : k(i); i.onerror = () => again ? setTimeout(() => load(src, 0).then(k, x), 4000) : x(src); i.src = src; });
const whole = async (src, o) => {
  let t = null, dead = false; const t0 = performance.now(), p = load(src, 1), i = await Promise.race([p.catch(() => 0), new Promise(k => { const w = setInterval(() => { if (t) clearInterval(w); else if (late(t0)) { clearInterval(w); k(0); } }, 500); })]);
  t = new T.Texture(i || paint()); if (!i) { console.warn('no picture yet', src); t.addEventListener('dispose', () => { if (!swap) dead = true; }); } let swap = false; if (!i) p.then(n => { if (dead) return; swap = true; t.dispose(); swap = false; t.image = n; t.needsUpdate = true; }).catch(() => {});
  t.flipY = false; t.premultiplyAlpha = false; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = o.anisotropy || 4; if (o.type) t.type = o.type; t.needsUpdate = true;
  // in the graphics card: the unpacked picture itself (as big again) can go
  if (window.LEAN && i) t.onUpdate = () => { t.onUpdate = null; const im = t.image; t.source.data = null; if (im?.src) { im.onload = im.onerror = null; im.src = 'data:,'; } }; return t; };
let coming = null;
async function strips(src, o) {
  const r = LOOK.r, gl = r.getContext(), G = gl.TEXTURE_2D, next = o.gently ? quiet : frame; if (o.gently) await quiet(); const m = await ask(src, o.fit || 128, o.fit); if (m.bad) throw m.bad;
  // reading it took a while: a sheet looks once more whether there is still room for it, anything else makes room
  if (!o.sheet) room(weigh(m.W, m.H, o)); else if ((window.VITALS?.tex || 0) + weigh(m.W, m.H, o) > SHEETS.top) { m.l.forEach(c => c.close()); throw 'room'; }
  const small = o.type === T.UnsignedShort5551Type, kind = small ? gl.UNSIGNED_SHORT_5_5_5_1 : gl.UNSIGNED_BYTE; let t = gl.createTexture(); t.src = src;
  // a sheet on its way over can be told to stop: room for somebody else (room() below)
  let off = false; const go = () => { if (off) throw 'room'; }; if (o.sheet) coming = () => { off = true; gl.deleteTexture(t); };
  const bind = () => { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(G, t); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_ALIGNMENT, 4]]) gl.pixelStorei(k, v); };
  try {
    bind(); gl.texStorage2D(G, Math.floor(Math.log2(Math.max(m.W, m.H))) + 1, small ? gl.RGB5_A1 : gl.RGBA8, m.W, m.H);
    gl.texParameteri(G, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(G, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(G, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(G, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(G, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.anisotropy || 4, r.capabilities.getMaxAnisotropy())); r.state.unbindTexture();
    let y = 0; for (const c of m.l) { await next(); go(); bind(); gl.texSubImage2D(G, 0, 0, y, c.width, c.height, gl.RGBA, kind, c); r.state.unbindTexture(); y += c.height; c.close(); }
    await next(); go(); bind(); gl.generateMipmap(G); r.state.unbindTexture(); const x = new T.ExternalTexture(t), mine = t; t = null; /* three.js never frees a picture it was handed: dispose() has to do it here */ x.addEventListener('dispose', () => gl.deleteTexture(mine)); return x;
  } finally { if (o.sheet) coming = null; if (t) gl.deleteTexture(t); }
}
// on a phone: mb megabytes are about to come. As many sharp sheets as it takes go first, the furthest before the others; their small copies are there at once. tend() brings them back when there is room
export function room(mb) { if (!LOOK.lean) return; for (;;) { const s = SHEETS.list.filter(s => s.sharp).sort((a, b) => b.d - a.d)[0]; if ((window.VITALS?.tex || 0) + mb <= SHEETS.top) return; if (coming) { coming(); coming = null; } else if (s) drop(s); else return; } }
const weigh = (w, h, o) => w * h * (o.type ? 2 : 4) * 4 / 3 / 1048576;
// the same picture for everybody who wears it (people: santa/body.js). Whoever takes another one instead gives the old one back with release(); the last one frees it
const WORN = new Map();
export function shared(src, o) { let e = WORN.get(src); if (!e) { WORN.set(src, e = { n: 0, p: picture(src, o) }); e.p.then(t => { t.userData.worn = src; }, () => WORN.delete(src)); } e.n++; return e.p; }
export function release(t) { const src = t?.userData?.worn, e = src && WORN.get(src); if (!e || --e.n > 0) return; WORN.delete(src); t.dispose(); }
export function picture(src, o = {}) { const p = bring(src, o); if (LOOK.lean && FOLK.what.test(src)) p.then(t => folk(t, src, o), () => {}); return p; }
function bring(src, o) {
  const can = LOOK.r && T.ExternalTexture && self.createImageBitmap && self.Worker;
  // asked for while loading: over to the graphics card at once, not when it is first seen. If the game has begun meanwhile, in strips after all
  if (!LOOK.play || !can) return whole(src, o).then(t => { if (!LOOK.play) { room(weigh(t.image?.width || 0, t.image?.height || 0, o)); LOOK.r?.initTexture(t); return t; } if (!can) return t; t.dispose(); return later(src, o); });
  return later(src, o);
}
function later(src, o) {
  asked++; const mine = line.then(() => strips(src, o)).catch(() => whole(src, o)).finally(() => asked--); line = mine.catch(() => {}); return mine;
}

// The painted sheet of a set (plates.webp, 2048 x 2048) into u.value. ON A COMPUTER with LOOK.soft (street.html, never for the shooting tools; ?small=1 / ?small=0) the start takes the small copy (tools/small.py), a tenth of the size, and sharpen() puts the real ones in its place as soon as he plays, one after the other. Every material has to share the one u.
// ON A PHONE (LOOK.lean, top of this file) they never all become sharp, that was 200 MB and the iPhone closed the page: the small one always stays there (1.5 MB), and the sharp one (10.7 MB, 16 bits a point) comes only for the sheets whose things stand nearest to the camera, as many as fit under SHEETS.most.
//   top: MB; before anything big goes over to the graphics card, sharp sheets give way (room() below) until it fits under this
//   most: MB of pictures altogether up to which another one may become sharp;   near: metres, further away the small one is as good;   stay: so much nearer (m) somebody else has to be before one that is sharp gives way
export const SHEETS = window.SHEETS = { most: window.LEANER ? 100 : 134, top: 140, one: 10.7, near: 16, stay: 1.5, every: 700, list: [] };
const due = [], lean = () => LOOK.lean, PHONE = { type: T.UnsignedShort5551Type };
export async function sheet(src, u) {
  if (lean()) try { const small = u.value = await picture(src.replace('.webp', '_s.webp'), PHONE); SHEETS.list.push({ src, u, small, sharp: null, d: 1e3, bad: 0 }); if (LOOK.play) sharpen(); return; } catch { }
  if (LOOK.soft && !LOOK.play && !await kept(src)) try { u.value = await picture(src.replace('.webp', '_s.webp')); due.push([src, u]); if (LOOK.play) sharpen(); return; } catch { }
  u.value = await picture(src);
}
// already on his phone from last time: then sharp at once
const kept = src => Promise.race([fetch(src, { cache: 'only-if-cached', mode: 'same-origin' }).then(r => { r.body?.cancel(); return r.ok; }).catch(() => false), new Promise(k => setTimeout(k, 300, false))]);
// how near is the nearest thing painted from each sheet: up to 160 of its painted points (aK.x over 90) a mesh, chosen once
const spots = new WeakMap(), eye = new T.Vector3(), way = new T.Vector3(), p0 = new T.Vector3(), inv = new T.Matrix4();
function points(g) { let l = spots.get(g); if (l) return l; const k = g.attributes.aK, p = g.attributes.position, at = []; if (k && p) for (let i = 0; i < k.count; i++) if (k.getX(i) > 90) at.push(i); const step = Math.max(1, at.length / 160); l = []; for (let i = 0; i < at.length; i += step) { const n = at[Math.floor(i)]; l.push(p.getX(n), p.getY(n), p.getZ(n)); } spots.set(g, l); return l; }
function measure() {
  const of = new Map(SHEETS.list.map(s => [s.u, s])); for (const s of SHEETS.list) s.d = LOOK.scene ? 1e3 : 0; if (!LOOK.scene) return; LOOK.cam.getWorldPosition(eye); LOOK.cam.getWorldDirection(way);
  LOOK.scene.traverseVisible(o => { const s = o.isMesh && of.get(o.material?.uniforms?.uPl); if (!s) return; const e = o.matrixWorld.elements, l = points(o.geometry); for (let i = 0; i < l.length; i += 3) { p0.set(l[i], l[i + 1], l[i + 2]); if (o.isInstancedMesh) { o.getMatrixAt(0, inv); p0.applyMatrix4(inv); } const x = e[0] * p0.x + e[4] * p0.y + e[8] * p0.z + e[12] - eye.x, y = e[1] * p0.x + e[5] * p0.y + e[9] * p0.z + e[13] - eye.y, z = e[2] * p0.x + e[6] * p0.y + e[10] * p0.z + e[14] - eye.z, d = Math.hypot(x, y, z) + (x * way.x + y * way.y + z * way.z < -.5 ? 8 : 0); if (d < s.d) s.d = d; } });
}
// before a loading picture opens: the nearest sheets sharp, at most ms
export async function settle(ms = 5000) { if (!lean()) return; const end = performance.now() + ms; while (performance.now() < end && await Promise.race([turn(true), new Promise(k => setTimeout(k, ms, 0))])); }
let row = Promise.resolve(); const turn = hurry => { const p = row.then(() => tend(hurry)); row = p.catch(() => { }); return p; };
const drop = s => { window.ALIVE?.note('small ' + s.src.split('/').at(-2)); const t = s.sharp; s.sharp = null; s.u.value = s.small; t.dispose(); };
async function tend(hurry) {
  measure(); const L = SHEETS.list.filter(s => s.bad < 3), have = L.filter(s => s.sharp), rest = (window.VITALS?.tex ?? 80) - have.length * SHEETS.one, fits = m => Math.max(0, Math.floor((m - rest) / SHEETS.one)), room = Math.max(fits(SHEETS.most), Math.min(have.length, fits(SHEETS.most + 5))); /* 5 MB of slack, or one would come and go for ever */
  const rank = s => s.d - (s.sharp ? SHEETS.stay : 0), want = L.filter(s => rank(s) < SHEETS.near).sort((a, b) => rank(a) - rank(b)).slice(0, room), next = want.find(s => !s.sharp), idle = have.filter(s => !want.includes(s)).sort((a, b) => b.d - a.d);
  // one that nobody needs may stay as long as there is room
  if (idle.length && (have.length > room || next && have.length >= room)) { drop(idle[0]); return 1; }
  if (next) try { const t = await strips(next.src, { ...PHONE, gently: !hurry, sheet: 1 }); next.sharp = t; next.u.value = t; window.ALIVE?.note('sharp ' + next.src.split('/').at(-2)); return 1; } catch (e) { if (e !== 'room') next.bad++; }
}
// PEOPLE, on a phone: the same as with the sheets. Whoever is further away than `far`, or not in the world at all (the club once he has left Main Street), wears a small copy of his paint; it is sharp again before one comes near. Once round the town all of them had stayed: 134 MB became 184 (Dec 28).
// Nobody who holds the texture notices: only what lies behind it in the graphics card is exchanged.   what: these files;   near, far: metres;   fit: the longer side of the small copy
export const FOLK = { what: /\/(people|mailman)\/[^/]+\.webp$/, near: 17, far: 24, /* so many metres further off, whoever is not to be seen: behind the shut door of a shop he only walks past (the gun lady was fetched sharp twice in 25 seconds) */ hid: 11, fit: 320, list: new Map() };
const behind = (t, g) => { if (t.isExternalTexture) { if (g) t.sourceTexture = g; return t.sourceTexture; } const q = LOOK.r.properties.get(t); if (g) q.__webglTexture = g; return q.__webglTexture; };
function folk(t, src, o) { if (!t || FOLK.list.has(t)) return; const e = { t, src, o, small: false, d: 0, bad: 0 }; FOLK.list.set(t, e); t.addEventListener('dispose', () => { if (t.isExternalTexture) LOOK.r.getContext().deleteTexture(t.sourceTexture); FOLK.list.delete(t); }); }
async function dress() {
  const L = FOLK.list; if (!L.size || !LOOK.play || !LOOK.scene || !LOOK.cam || !T.ExternalTexture || !self.createImageBitmap || !self.Worker) return; for (const e of L.values()) e.d = 1e3; LOOK.cam.getWorldPosition(eye);
  /* hundreds of things share a material: each one is asked once a round what it wears */ const wears = new Map(), of = a => { let l = wears.get(a); if (l === undefined) { l = null; const u = a.uniforms; for (const k in u) { const e = u[k]?.value?.isTexture && L.get(u[k].value); if (e) (l ||= []).push(e); } wears.set(a, l); } return l; };
  const go = (m, hid) => { hid ||= !m.visible; for (const k of m.children) go(k, hid); const l = m.isMesh && m.material?.uniforms && of(m.material); if (!l) return; let d = -1; for (const e of l) { if (d < 0) { const q = m.matrixWorld.elements; d = Math.hypot(q[12] - eye.x, q[13] - eye.y, q[14] - eye.z) + (hid ? FOLK.hid : 0); } if (d < e.d) e.d = d; } }; go(LOOK.scene, false);
  const l = [...L.values()].filter(e => e.bad < 2), next = l.filter(e => e.small && e.d < FOLK.near).sort((a, b) => a.d - b.d)[0] || l.filter(e => !e.small && e.d > FOLK.far && behind(e.t)).sort((a, b) => b.d - a.d)[0]; if (!next) return;
  const small = !next.small; try { const x = await strips(next.src, small ? { ...next.o, fit: FOLK.fit } : next.o), g = x.sourceTexture; if (!L.has(next.t)) { x.dispose(); return 1; } const old = behind(next.t); behind(next.t, g); next.small = small; LOOK.r.getContext().deleteTexture(old); LOOK.r.state.unbindTexture(); return 1; } catch { next.bad++; }
}
// a round of its own: the sheets wait while he fights, a face right in front of him must not
async function people() { for (;;) { let more = 0; try { more = await dress(); } catch (e) { console.warn(e); } if (!more) await new Promise(k => setTimeout(k, SHEETS.every / 2)); } }
let busy = false;
export async function sharpen() {
  if (busy) return; busy = true;
  if (lean()) { people(); for (;;) { try { await turn(); } catch (e) { console.warn(e); } await new Promise(k => setTimeout(k, SHEETS.every)); } }
  for (let d; d = due.shift();) { const [src, u] = d, was = u.value; try { const can = LOOK.r && T.ExternalTexture && self.createImageBitmap && self.Worker, t = await (can ? strips(src, { gently: true }).catch(() => strips(src, { gently: true })) : whole(src, {})); if (u.value === was) { u.value = t; was.dispose(); } else t.dispose(); } catch { } }
  busy = false;
}
// a person's model, packed (.glz, tools/small.py); a browser that cannot unpack it, or no such file: the plain one
export async function glb(L, src) {
  try { const r = await fetch(src.replace('.glb', '.glz')); if (!r.ok) throw 0; return await L.parseAsync(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), src.slice(0, src.lastIndexOf('/') + 1)); } catch { return L.loadAsync(src); }
}
