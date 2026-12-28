// A SIMPLE VERSION of something for when it is far off, made from the thing itself: corners that lie closer together than `cell` metres become one, what has no area left is not drawn.
// Only what is really drawn is touched: the parts a packed thing is made of (assets/pack.js, layers 0) must keep their own geometry, or they are taken out of the pack.
//   const W = thin(root, .05);  W(true) = simple, W(false) = as it is.   The corners are shared with the full version, only a second list of triangles is kept.
import * as T from 'three';
const made = new WeakMap();
// a list of triangles is made a little at a time (thinning() below, once a picture): in one go it was 25 to 35 ms, when half a street got its simple form at once
function* less(g, cell) {
  const kept = made.get(g) || {}; if (kept[cell]) return kept[cell]; made.set(g, kept); const P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, C = g.attributes.color, B = g.attributes.skinIndex, id = new Map(), rep = new Uint32Array(P.count), spot = new Uint32Array(P.count); let next = 0;
  // one corner stands for its cell; every colour in it has its own, so that red stays red
  const spots = new Map(), q = v => Math.round(v / cell) + 4096; for (let i = 0; i < P.count; i++) { if (i % 1500 === 1499) yield; const k = ((q(P.getX(i)) * 8192 + q(P.getY(i))) * 8192 + q(P.getZ(i))) * 1024 + (B ? B.getX(i) : 0); let s = spots.get(k); if (s === undefined) spots.set(k, s = next++); spot[i] = s; const c = C ? s * 4096 + (C.getX(i) * 7 | 0) * 256 + (C.getY(i) * 7 | 0) * 16 + (C.getZ(i) * 7 | 0) : s; let r = id.get(c); if (r === undefined) id.set(c, r = i); rep[i] = r; }
  const out = [], seen = new Set(); for (let i = 0; i < n; i += 3) { if (i % 3000 === 2997) yield; const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2, x = spot[a], y = spot[b], z = spot[c]; if (x === y || y === z || x === z) continue; const m = Math.min(x, y, z), k = m === x ? (x * next + y) * next + z : m === y ? (y * next + z) * next + x : (z * next + x) * next + y; if (seen.has(k)) continue; seen.add(k); out.push(rep[a], rep[b], rep[c]); }
  const f = new T.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new T.BufferAttribute(P.count > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); f.boundingSphere = g.boundingSphere; kept[cell] = f; return f;
}
const jobs = []; let it = null;
export function thinning(ms = 2) { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < ms) { const j = jobs[0]; if (!j.want()) { jobs.shift(); if (it) made.delete(j.g); it = null; continue; } it ||= less(j.g, j.cell); const r = it.next(); if (r.done) { it = null; jobs.shift(); j.then(r.value); } } }
export function thin(root, cell = .05, least = 300) {
  let L = null, on = false; return far => { if (far === on) return; on = far; if (far) { const M = L = []; root.traverse(m => { if (m.isMesh && m.layers.mask && !m.isInstancedMesh && !m.geometry.isInstancedBufferGeometry && m.geometry.attributes.position?.count > least) M.push([m, m.geometry]); }); for (const [m, g] of M) { const f = made.get(g)?.[cell]; if (f) m.geometry = f; else jobs.push({ g, cell, want: () => L === M, then: f => { m.geometry = f; } }); } /* a page without warm.js has nobody who does it later */ if (!globalThis.WARM) thinning(1e9); } else { for (const [m, g] of L) m.geometry = g; L = null; } };
}
// A WIDE MESH IN SQUARES of `size` metres, so that the part behind the camera is not drawn. All squares share the same corners.
export function squares(mesh, size) {
  const g = mesh.geometry, P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, at = i => ix ? ix.getX(i) : i, cells = new Map(), v = new T.Vector3();
  for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), k = Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / size) + '_' + Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / size); (cells.get(k) || cells.set(k, []).get(k)).push(a, b, c); }
  return [...cells.values()].map(L => { const f = new T.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new T.BufferAttribute(P.count > 65535 ? new Uint32Array(L) : new Uint16Array(L), 1)); const box = new T.Box3(); for (const i of L) box.expandByPoint(v.fromBufferAttribute(P, i)); f.boundingSphere = box.getBoundingSphere(new T.Sphere()); f.boundingSphere.radius += .3; const m = new T.Mesh(f, mesh.material); Object.assign(m.userData, mesh.userData); m.renderOrder = mesh.renderOrder; return m; });
}
