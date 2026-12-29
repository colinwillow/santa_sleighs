// WHAT NOBODY READS RESTS FOLDED UP. three.js keeps the numbers of every shape in ordinary memory after sending them to the graphics chip: 280 MB after one lap round the town, on a phone that closes the page at some point. Packed they are 50.
// Numbers nobody has asked for in a while are packed by the browser on the side and let go. Whoever reads `attribute.array` gets them as ever: they unfold by themselves at that moment. Nobody has to know about it.
//   import './cold.js' early: from then on it knows every attribute a shape is given.   cold(object, 'key') for a typed array in any other place that is not written to.   COLD.step(dt) once a frame.   await COLD.soon(geometry): unfold on the side, before it is needed (chip.js, before it sends something up)
// Safe by itself: whoever has kept the array itself keeps the very same one (WeakRef), so nothing is ever written into a copy. What has changed since it was packed is packed anew. What moves (DynamicDrawUsage) stays open, what is read again and again mostly.
import * as T from 'three';
import { inflate } from '../../assets/inflate.js';
// rest: seconds unread until it is packed, doubled when somebody asks again within `often` seconds, up to `long`; small: bytes; big: from so many on it goes first; ms: of a frame at most, for looking through and handing over; jobs: at the same time
export const COLD = { on: new URLSearchParams(globalThis.location?.search).get('cold') !== '0' && !!globalThis.CompressionStream && !!globalThis.WeakRef, rest: 6, often: 15, long: 100, small: 3000, ms: 1.2, jobs: 8, big: 40000, stat: { packed: 0, from: 0, open: 0, now: 0, ms: 0, side: 0 } };
const all = new Map(), known = new WeakMap(), st = COLD.stat; let now = 0, jobs = 0, n5 = 0, line = null;
// a number that changes when anything in it changes
const sum = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), w = a.byteOffset % 4 ? null : new Int32Array(a.buffer, a.byteOffset, a.byteLength >> 2); let h = a.byteLength | 0; if (w) for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619) ^ h >>> 13; for (let i = w ? w.length * 4 : 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); return h; };
const pass = (bytes, S) => new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer();
const free = o => o instanceof T.BufferAttribute || o instanceof T.InterleavedBuffer ? o.usage === T.StaticDrawUsage && o.updateRanges.length === 0 : true;
function open(e, a) { const o = e.o.deref(); if (!o) return a; e.shut = false; e.held = null; e.t = now; e.rest = now - e.at < COLD.often ? Math.min(COLD.long, e.rest * 2) : COLD.rest; Object.defineProperty(o, e.k, { value: a, writable: true, enumerable: true, configurable: true }); return a; }
const born = (e, buf) => new e.C(buf);
// shut: only a small box of packed bytes is left, and a door that opens when somebody knocks
// `held`: still lying there open, while it is being packed. If somebody asks for it in that time, it stays open
function shut(e, o, held = null) { const a = held || o[e.k]; e.weak = new WeakRef(a); e.held = held; e.at = now; e.shut = true; Object.defineProperty(o, e.k, { enumerable: true, configurable: true, get: () => { const a = e.weak.deref(); if (a) return open(e, a); const t = performance.now(), b = born(e, inflate(e.z, new Uint8Array(e.n)).buffer); COLD.who?.(e, o); st.now++; st.ms += performance.now() - t; return open(e, b); }, set: v => { e.z = null; open(e, v); } }); }
async function pack(e, o) {
  const a = o[e.k], h = sum(a); if (e.z && e.h === h && e.n === a.byteLength && e.C === a.constructor) { shut(e, o); return; }
  e.z = null; e.n = a.byteLength; e.C = a.constructor; e.h = h; const v = e.v = o.version, id = e.job = (e.job || 0) + 1; shut(e, o, a); jobs++;
  try { const z = new Uint8Array(await pass(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), new CompressionStream('deflate-raw'))); if (e.held !== a || e.job !== id) return; const p = e.o.deref(); if (!p) return; if (p.version !== v || z.byteLength > a.byteLength * .8) { e.never = p.version === v; open(e, a); return; } e.z = z; e.held = null; } catch (x) { e.never = true; if (e.held === a && e.job === id) open(e, a); } finally { jobs--; next(); }
}
export function cold(o, k = 'array') {
  if (!COLD.on || !o || !ArrayBuffer.isView(Object.getOwnPropertyDescriptor(o, k)?.value)) return; let m = known.get(o); if (!m) known.set(o, m = {}); if (m[k] || o[k].byteLength < COLD.small) return;
  const e = m[k] = { o: new WeakRef(o), k, t: now, rest: COLD.rest, v: o.version, z: null, shut: false }; all.set(n5++, e);
}
const know = a => { if (a?.isInterleavedBufferAttribute) cold(a.data); else if (a) cold(a); }, G = T.BufferGeometry.prototype;
if (COLD.on) { const sa = G.setAttribute, si = G.setIndex; G.setAttribute = function (k, a) { know(a); return sa.call(this, k, a); }; G.setIndex = function (i) { const r = si.call(this, i); know(this.index); return r; }; }
// on the side: everything a shape needs, unfolded without a picture waiting for it. Answers at once when nothing is shut
COLD.soon = g => { const l = []; const see = a => { const o = a?.isInterleavedBufferAttribute ? a.data : a, e = o && known.get(o)?.array; if (e?.shut) l.push(e); }; for (const k in g.attributes) see(g.attributes[k]); see(g.index); if (!l.length) return null; return Promise.all(l.map(async e => { const w = e.weak.deref(); if (w) { open(e, w); return; } const b = born(e, await pass(e.z, new DecompressionStream('deflate-raw'))); if (e.shut) { const w2 = e.weak.deref(); st.side++; open(e, w2 || b); } })).catch(() => {}); };
// how many bytes, without unfolding it
COLD.size = a => { const o = a?.data || a, e = o && known.get(o)?.array; return e?.shut ? e.n : o?.array?.byteLength || 0; };
COLD.step = dt => { now += dt; used = 0; next(); };
// one round for the large ones, a round for the small ones when no large one was due
let used = 0, fine = false, due = false; function next() {
  if (!COLD.on || used >= COLD.ms) return; const t0 = performance.now(); let n = 0; if (!line) { line = all.entries(); fine = !due; due = false; }
  while (n++ < 400 && jobs < COLD.jobs && used + performance.now() - t0 < COLD.ms) { const q = line.next(); if (q.done) { line = null; break; } /* once round is enough for this frame */ const [id, e] = q.value, o = e.o.deref(); if (!o) { all.delete(id); continue; } if (e.shut) { /* written to by somebody who has kept the array itself */ if (o.version !== e.v) { const w = e.weak.deref(); if (w) open(e, w); e.v = o.version; } continue; } if (e.never || now - e.t < e.rest) continue; const a = o[e.k]; if (!ArrayBuffer.isView(a) || a.byteLength < COLD.small) continue; if (a.byteLength < COLD.big && !fine) continue; if (!free(o) || o.version !== e.v) { e.v = o.version; e.t = now; continue; } due ||= a.byteLength >= COLD.big; pack(e, o); }
  used += performance.now() - t0;
}
// for the lists: MB packed, what they would be open, what lies open
COLD.count = () => { let z = 0, n = 0, w = 0; for (const e of all.values()) { const o = e.o.deref(); if (!o) continue; if (e.z) z += e.z.byteLength; if (e.shut) n += e.n; else w += o[e.k]?.byteLength || 0; } return { packed: z / 1048576, from: n / 1048576, open: w / 1048576, now: st.now, ms: st.ms, side: st.side }; };
