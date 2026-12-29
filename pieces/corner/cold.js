// WHAT NOBODY READS RESTS FOLDED UP. three.js keeps the numbers of every shape in ordinary memory after sending them to the graphics chip: 280 MB after one lap round the town, on a phone that closes the page at some point. Packed they are 50.
// Numbers nobody has asked for in a while are packed by the browser on the side and let go. Whoever reads `attribute.array` gets them as ever: they unfold by themselves at that moment. Nobody has to know about it.
//   import './cold.js' early: from then on it knows every attribute a shape is given.   cold(object, 'key') for a typed array in any other place that is not written to.   COLD.step(dt) once a frame.   await COLD.soon(geometry): unfold on the side, before it is needed (chip.js, before it sends something up)
// Safe by itself: whoever has kept the array itself keeps the very same one (WeakRef), so nothing is ever written into a copy. What has changed since it was packed is packed anew. What moves (DynamicDrawUsage) stays open, what is read again and again mostly.
// Whole houses come as one block that hundreds of attributes share. A block stays as long as one of them lies open, were it 12 bytes: so the small ones, and what cannot be packed, get a copy of their own (`own`), as carefully as the rest. That was 70 MB.
import * as T from 'three';
import { inflate } from '../../assets/inflate.js';
// rest: seconds unread until it is packed, doubled when somebody asks again within `often` seconds, up to `long`; small: bytes; big: from so many on it goes first; ms: of a frame at most, for looking through and handing over; jobs: at the same time; near: what stands within so many metres of him is unfolded on the side and stays open, so that no shot and no blow has to wait for it, looked at every `look` seconds
export const COLD = { on: new URLSearchParams(globalThis.location?.search).get('cold') !== '0' && !!globalThis.CompressionStream && !!globalThis.WeakRef, rest: 6, often: 15, long: 100, small: 3000, ms: 1.2, jobs: 8, big: 40000, near: 26, look: .7, stat: { packed: 0, from: 0, open: 0, now: 0, ms: 0, side: 0 } };
const all = new Map(), known = new WeakMap(), st = COLD.stat; let now = 0, jobs = 0, n5 = 0, line = null;
// a number that changes when anything in it changes
const sum = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), w = a.byteOffset % 4 ? null : new Int32Array(a.buffer, a.byteOffset, a.byteLength >> 2); let h = a.byteLength | 0; if (w) for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619) ^ h >>> 13; for (let i = w ? w.length * 4 : 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); return h; };
const pass = (bytes, S) => new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer();
const free = o => o instanceof T.BufferAttribute || o instanceof T.InterleavedBuffer ? o.usage === T.StaticDrawUsage && o.updateRanges.length === 0 : true;
const shared = a => a.buffer.byteLength > a.byteLength;
function open(e, a) { const o = e.o.deref(); if (!o) return a; e.shut = false; if (e.c === a) e.done = true; e.c = null; e.held = null; e.t = now; e.rest = now - e.at < COLD.often ? Math.min(COLD.long, e.rest * 2) : COLD.rest; Object.defineProperty(o, e.k, { value: a, writable: true, enumerable: true, configurable: true }); return a; }
const born = (e, buf) => new e.C(buf);
// shut: only a small box of packed bytes is left, and a door that opens when somebody knocks
// `held`: still lying there open, while it is being packed. If somebody asks for it in that time, it stays open
function shut(e, o, held = null) { const a = held || o[e.k]; e.weak = new WeakRef(a); e.held = held; e.at = now; e.shut = true; Object.defineProperty(o, e.k, { enumerable: true, configurable: true, get: () => { const a = e.weak.deref(); if (a) return open(e, a); const t = performance.now(), b = born(e, inflate(e.z, new Uint8Array(e.n)).buffer); COLD.who?.(e, o); st.now++; st.ms += performance.now() - t; return open(e, b); }, set: v => { e.z = null; open(e, v); } }); }
// a copy of its own waits behind the door; whoever still has the old one (or asks while it is there) keeps the old one
function own(e, o) { const a = o[e.k]; e.c = a.slice(); e.n = a.byteLength; e.v = o.version; e.weak = new WeakRef(a); e.at = now; e.shut = true; Object.defineProperty(o, e.k, { enumerable: true, configurable: true, get: () => open(e, e.weak.deref() || e.c), set: v => { open(e, v); } }); }
async function pack(e, o) {
  const a = o[e.k], h = sum(a); if (e.z && e.h === h && e.n === a.byteLength && e.C === a.constructor) { shut(e, o); return; }
  e.z = null; e.n = a.byteLength; e.C = a.constructor; e.h = h; const v = e.v = o.version, id = e.job = (e.job || 0) + 1; shut(e, o, a); jobs++;
  try { const z = new Uint8Array(await pass(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), new CompressionStream('deflate-raw'))); if (e.held !== a || e.job !== id) return; const p = e.o.deref(); if (!p) return; if (p.version !== v || z.byteLength > a.byteLength * .8) { e.never = p.version === v; open(e, a); return; } e.z = z; e.held = null; } catch (x) { e.never = true; if (e.held === a && e.job === id) open(e, a); } finally { jobs--; next(); }
}
export function cold(o, k = 'array') {
  if (!COLD.on || !o || !ArrayBuffer.isView(Object.getOwnPropertyDescriptor(o, k)?.value)) return; let m = known.get(o); if (!m) known.set(o, m = {}); if (m[k] || o[k].byteLength < COLD.small && !shared(o[k])) return;
  const e = m[k] = { o: new WeakRef(o), k, t: now, rest: COLD.rest, v: o.version, z: null, shut: false }; all.set(n5++, e);
}
// PARTS: the numbers of a part are a stretch of its house's one big array (assets/pack.js). A strong view of them kept that array for ever, folded or not. Now a part has nothing of its own: whoever reads it gets the stretch, for `rest` seconds as a plain property (loops over it stay fast), then it goes back.
// Whoever keeps such a view keeps the big array too (`keep`), so what he writes into it is never written into a copy
const part = Symbol('part'), keep = new WeakMap(), lent = new Set();
function lend() { const p = this[part], A = p.A.array; let v = p.w?.deref(); if (!v || v.buffer !== A.buffer) { v = A.subarray(p.from, p.to); p.w = new WeakRef(v); } keep.set(v, A); p.t = now; p.v = this.version; lent.add(this); Object.defineProperty(this, 'array', { value: v, writable: true, enumerable: true, configurable: true }); return v; }
function give(v) { this[part] = null; Object.defineProperty(this, 'array', { value: v, writable: true, enumerable: true, configurable: true }); }
const back = a => Object.defineProperty(a, 'array', { get: lend, set: give, enumerable: true, configurable: true });
// a is from now on the numbers from..to of A
export function stretch(a, A, from, to) { if (!COLD.on) { a.array = A.array.subarray(from, to); return; } const m = known.get(a) || {}; if (m.array) m.array.gone = true; m.array = { part: A, n: (to - from) * A.array.BYTES_PER_ELEMENT }; known.set(a, m); a[part] = { A, from, to, w: null, t: 0, v: 0 }; back(a); }
let sweep = 0; const tidy = () => { if (now < sweep) return; sweep = now + 2; for (const a of lent) { const p = a[part]; if (!p || Object.getOwnPropertyDescriptor(a, 'array').value !== p.w?.deref()) { lent.delete(a); continue; } if (now - p.t < COLD.rest) continue; if (a.version !== p.v) void p.A.array; /* written to: packed anew */ lent.delete(a); back(a); } };
const know = a => { if (a?.isInterleavedBufferAttribute) cold(a.data); else if (a) cold(a); }, G = T.BufferGeometry.prototype;
if (COLD.on) { const sa = G.setAttribute, si = G.setIndex; G.setAttribute = function (k, a) { know(a); return sa.call(this, k, a); }; G.setIndex = function (i) { const r = si.call(this, i); know(this.index); return r; }; }
// on the side: everything a shape needs, unfolded without a picture waiting for it. Answers at once when nothing is shut
COLD.soon = g => { const l = []; const see = a => { const o = a?.isInterleavedBufferAttribute ? a.data : a, e = o && known.get(o)?.array; if (e?.part) { see(e.part); return; } if (e?.shut && !l.includes(e)) l.push(e); else if (e) e.t = now; }; for (const k in g.attributes) see(g.attributes[k]); see(g.index); if (!l.length) return null; return Promise.all(l.map(e => e.coming ||= unfold(e))); };
// once only, however many ask while it is being done
const unfold = async e => { try { const w = e.weak.deref() || e.c; if (w) { open(e, w); return; } const z = e.z, b = born(e, await pass(z, new DecompressionStream('deflate-raw'))); if (e.shut && e.z === z) { const w2 = e.weak.deref(); st.side++; open(e, w2 || b); } } catch (x) { /* whoever needs it unfolds it himself */ } finally { e.coming = null; } };
// how many bytes, without unfolding it
COLD.size = a => { const o = a?.data || a, e = o && known.get(o)?.array; return e?.shut || e?.part ? e.n : o?.array?.byteLength || 0; };
COLD.step = dt => { now += dt; used = 0; tidy(); next(); };
// also what is switched off just now: it is shown in one picture, all of it
let next5 = 0; const at5 = new T.Vector3(); COLD.around = (S, p, roots = []) => { if (!COLD.on || now < next5) return; next5 = now + COLD.look;
  for (const A of S.here || []) { const q = A.root?.position; if (!q || Math.hypot(q.x - p.x, q.z - p.z) > COLD.near + (A.root.userData.reach || 0)) continue; for (const m of A.root.children) if (m.userData.packed) COLD.soon(m.geometry); }
  for (const r of roots) for (const m of r.children) { const b = m.geometry?.boundingSphere; if (!b || !(b.radius > 0)) continue; at5.copy(b.center).applyMatrix4(m.matrixWorld); if (Math.hypot(at5.x - p.x, at5.z - p.z) - b.radius < COLD.near) COLD.soon(m.geometry); } };
// one round for the large ones, a round for the small ones when no large one was due
let used = 0, fine = false, due = false; function next() {
  if (!COLD.on || used >= COLD.ms) return; const t0 = performance.now(); let n = 0; if (!line) { line = all.entries(); fine = !due; due = false; }
  while (n++ < 400 && jobs < COLD.jobs && used + performance.now() - t0 < COLD.ms) { const q = line.next(); if (q.done) { line = null; break; } /* once round is enough for this frame */ const [id, e] = q.value, o = e.o.deref(); if (!o || e.gone) { all.delete(id); continue; } if (e.shut) { /* written to by somebody who has kept the array itself */ if (o.version !== e.v) { const w = e.weak.deref(); if (w) open(e, w); e.v = o.version; } else if (e.c && now - e.at > COLD.rest && !e.weak.deref()) { open(e, e.c); all.delete(id); } continue; } if (e.done) { if (e.never || e.n < COLD.small) { all.delete(id); continue; } e.done = false; } if (now - e.t < e.rest) continue; const a = o[e.k]; if (!ArrayBuffer.isView(a)) continue; if (e.never || a.byteLength < COLD.small) { if (!shared(a)) all.delete(id); else if (free(o) && o.version === e.v) own(e, o); else { e.v = o.version; e.t = now; } continue; } if (a.byteLength < COLD.big && !fine) continue; if (!free(o) || o.version !== e.v) { e.v = o.version; e.t = now; continue; } due ||= a.byteLength >= COLD.big; pack(e, o); }
  used += performance.now() - t0;
}
// for the lists: MB packed, what they would be open, what lies open
COLD.count = () => { let z = 0, n = 0, w = 0; for (const e of all.values()) { const o = e.o.deref(); if (!o || e.gone) continue; if (e.z) z += e.z.byteLength; if (e.shut) n += e.n; else w += o[e.k]?.byteLength || 0; } return { packed: z / 1048576, from: n / 1048576, open: w / 1048576, now: st.now, ms: st.ms, side: st.side }; };
