// What stands far away in the street is drawn in a simpler form of itself: the same thing in the same pose with the same paint and the same moves, only with fewer corners, without the outline shell and without the short strokes.
// Nothing is exchanged in the scene. Right before a picture the meshes get the simple shape, right after it they have their own back, so nobody else need know about this (shadows, blows, hands see the real thing).
// Whatever the kit made and stands in the scene, whoever hunts (S.hunts), and the street itself are looked after without being asked; something else big: S.distant.add(its root). People bring shorter lists of triangles: people/far.bin, written by people/far_all.mjs (run it again after a new .glb).
import * as T from 'three';
// from: metres from the camera to the middle of a thing, its own radius on top. back: it becomes itself again this much nearer. cell: how coarse, a part of its size, between least and most (metres). stroke: the shortest line that stays.
// mid: the step between: still with its outline, from `from` metres on plus `by` for every metre of its radius, never later than the far one. half: people
// piece: a stretch of the street (zones.js), measured to its nearest corner, the farthest step first. bare: people without an outline. tight: a picture with more triangles than the first number draws all these distances in, by the second number to nothing, never below the third (a part of 1); slowly, so nothing jumps
// part: and never more than this part of the size of the bit it belongs to (an eye, a spot on a hat lie a few millimetres before what is behind them); the second number is for the street, mostly heaps of snow. err: how far the simple shape may lie beside the real one, a part of the cell. crumb: loose bits smaller than this part of the cell go. behind: only ever seen through a window, so it may be simple sooner
// big: a house, the title sign: with a radius from here on he always stands close to it, so in a crowded picture it takes the step between even then (a few millimetres off)
// slice: milliseconds a frame for making the simple shapes
export const AFAR = { on: new URLSearchParams(globalThis.location?.search).get('afar') !== '0', from: 11.5, back: .6, cell: .026, least: .035, most: .11, stroke: .22, mid: { from: 3.2, by: 1.6, cell: .011, least: .024, most: .036, stroke: .07 }, piece: [{ from: 25, cell: .17, stroke: .4 }, { from: 11, cell: .11, stroke: .2 }], person: 12, half: 3, bare: 20, slice: 3, err: .16, part: [.012, .04], crumb: .3, big: 3, behind: /living_room_closed/, tight: [130000, 42000, .35] };
const lows = [0, 1, 2, 3].map(() => new WeakMap()), queue = [], waiting = lows.map(() => new WeakSet());
const HULL = new Set(['position', 'normal', 'skinIndex', 'skinWeight']), shapeOf = g => g.attributes.aA ? 'ink' : (g.attributes.aK || g.attributes.aL) && !g.index ? 'fill' : g.attributes.normal && g.attributes.position && !g.index && !g.isInstancedBufferGeometry && Object.keys(g.attributes).every(k => HULL.has(k)) ? 'hull' : null;
const stamp = g => { const a = g.attributes, p = a.aA || a.position; return p.version; };
// some of a mesh's corners, with everything they carry
function pick(g, ids, ink, pos) {
  const o = ink ? new T.InstancedBufferGeometry() : new T.BufferGeometry(), At = ink ? T.InstancedBufferAttribute : T.BufferAttribute;
  for (const k in g.attributes) { const a = g.attributes[k]; if (ink && !a.isInstancedBufferAttribute) { o.setAttribute(k, a); continue; } const z = a.itemSize, src = a.array, b = new src.constructor(ids.length * z); if (k === 'position' && pos) b.set(pos); else for (let i = 0; i < ids.length; i++) for (let e = 0; e < z; e++) b[i * z + e] = src[ids[i] * z + e]; o.setAttribute(k, new At(b, z, a.normalized)); }
  if (ink) { o.setIndex(g.index); o.instanceCount = ids.length; } o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
}
export function* simpler(g, cell, stroke, part = AFAR.part[0]) {
  const kind = shapeOf(g), J = g.attributes.skinIndex?.array;
  if (kind === 'ink') { const A = g.attributes.aA.array, B = g.attributes.aB.array, n = g.instanceCount ?? A.length / 4, ids = []; for (let i = 0; i < n; i++) { const e = i * 4; if (Math.hypot(A[e] - B[e], A[e + 1] - B[e + 1], A[e + 2] - B[e + 2]) >= stroke) ids.push(i); } return ids.length > n * .85 ? null : pick(g, ids, true); }
  // one edge after the other is folded together, always the one that changes the shape least, until that would be more than the allowed error. Edges of a colour and open edges hold on to their line. Corners stay joined, so nothing tears; what is smaller than a part of the cell goes
  const P = g.attributes.position.array, C = g.attributes.color?.array, K = g.attributes.aK?.array, cz = g.attributes.color?.itemSize || 0, kz = g.attributes.aK?.itemSize || 0, n = P.length / 9 | 0, V = new Int32Array(n * 3), at = new Map(), X = []; let c = 0;
  for (let i = 0; i < n * 3; i++) { const e = i * 3, k = ((Math.round(P[e] * 2000) + 65536) * 131072 + Math.round(P[e + 1] * 2000) + 65536) * 131072 + Math.round(P[e + 2] * 2000) + 65536, k2 = k + (J ? '/' + J[i * 4] : ''); let a = at.get(k2); if (a === undefined) { at.set(k2, a = c++); X.push(P[e], P[e + 1], P[e + 2]); } V[i] = a; if (i % 3000 === 2999) yield; }
  at.clear(); yield; const live = new Uint8Array(n).fill(1), T3 = Array.from({ length: c }, () => []), Q = new Float64Array(c * 11), up = new Int32Array(c).map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const N = (a, b, d) => { a *= 3; b *= 3; d *= 3; const ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[d] - X[a], vy = X[d + 1] - X[a + 1], vz = X[d + 2] - X[a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  const plane = (v, x, y, z, a, w) => { const d = -(x * X[a * 3] + y * X[a * 3 + 1] + z * X[a * 3 + 2]), o = v * 11; Q[o] += w * x * x; Q[o + 1] += w * x * y; Q[o + 2] += w * x * z; Q[o + 3] += w * x * d; Q[o + 4] += w * y * y; Q[o + 5] += w * y * z; Q[o + 6] += w * y * d; Q[o + 7] += w * z * z; Q[o + 8] += w * z * d; Q[o + 9] += w * d * d; };
  const paint = (s, t) => { for (let e = 0; e < cz; e++) if (Math.abs(C[s * 3 * cz + e] - C[t * 3 * cz + e]) > .02) return true; for (let e = 0; e < kz; e++) if (Math.abs(K[s * 3 * kz + e] - K[t * 3 * kz + e]) > .02) return true; return false; };
  const edges = new Map();
  for (let t = 0; t < n; t++) { const a = V[t * 3], b = V[t * 3 + 1], d = V[t * 3 + 2]; if (a === b || b === d || a === d) { live[t] = 0; continue; } const m = N(a, b, d), l = Math.hypot(...m); up[root(a)] = root(b); up[root(b)] = root(d); T3[a].push(t); T3[b].push(t); T3[d].push(t);
    if (l > 1e-12) for (const v of [a, b, d]) { plane(v, m[0] / l, m[1] / l, m[2] / l, a, l); Q[v * 11 + 10] += l; }
    for (const [p, q] of [[a, b], [b, d], [d, a]]) { const k = Math.min(p, q) * c + Math.max(p, q), e = edges.get(k); if (e) e.push(t); else edges.set(k, [t]); } if (t % 1200 === 1199) yield; }
  yield; const box = new Map(); for (let v = 0; v < c; v++) { const r = root(v); let b = box.get(r); if (!b) box.set(r, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let e = 0; e < 3; e++) { b[e] = Math.min(b[e], X[v * 3 + e]); b[e + 3] = Math.max(b[e + 3], X[v * 3 + e]); } }
  for (let t = 0; t < n; t++) if (live[t]) { const b = box.get(root(V[t * 3])); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < cell * AFAR.crumb) live[t] = 0; }
  yield; let k = 0; for (const [e, l] of edges) { if (l.length === 2 && !paint(l[0], l[1])) continue; const p = Math.floor(e / c), q = e % c, dx = X[q * 3] - X[p * 3], dy = X[q * 3 + 1] - X[p * 3 + 1], dz = X[q * 3 + 2] - X[p * 3 + 2], L = Math.hypot(dx, dy, dz); if (L < 1e-9) continue;
    for (const t of l) { const m = N(V[t * 3], V[t * 3 + 1], V[t * 3 + 2]), x = m[1] * dz - m[2] * dy, y = m[2] * dx - m[0] * dz, z = m[0] * dy - m[1] * dx, h = Math.hypot(x, y, z); if (h > 1e-14) { plane(p, x / h, y / h, z / h, p, L * L); plane(q, x / h, y / h, z / h, p, L * L); } } if (++k % 800 === 0) yield; }
  // a heap of edges, cheapest first; an old entry is known by its corners' age
  const lim = new Float64Array(c); for (let v = 0; v < c; v++) { const b = box.get(root(v)); lim[v] = Math.min(cell * AFAR.err, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * part) ** 2; }
  const age = new Int32Array(c), heap = [], put = h => { let i = heap.length; heap.push(h); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= h[0]) break; heap[i] = heap[p]; i = p; } heap[i] = h; };
  const take = () => { const top = heap[0], h = heap.pop(), l = heap.length; if (l) { let i = 0; for (;;) { let q = i * 2 + 1; if (q >= l) break; if (q + 1 < l && heap[q + 1][0] < heap[q][0]) q++; if (heap[q][0] >= h[0]) break; heap[i] = heap[q]; i = q; } heap[i] = h; } return top; };
  const off = (a, b, x, y, z) => { const p = a * 11, q = b * 11, w = Q[p + 10] + Q[q + 10] || 1, g = e => Q[p + e] + Q[q + e]; return Math.abs(g(0) * x * x + 2 * g(1) * x * y + 2 * g(2) * x * z + 2 * g(3) * x + g(4) * y * y + 2 * g(5) * y * z + 2 * g(6) * y + g(7) * z * z + 2 * g(8) * z + g(9)) / w; };
  const offer = (a, b) => { const p = a * 3, q = b * 3; let best = 1e9, how = 0; for (const h of [0, 1, .5]) { const o = off(a, b, X[p] + (X[q] - X[p]) * h, X[p + 1] + (X[q + 1] - X[p + 1]) * h, X[p + 2] + (X[q + 2] - X[p + 2]) * h); if (o < best - 1e-12) { best = o; how = h; } } if (best <= lim[a]) put([best + 1e-7 * Math.hypot(X[p] - X[q], X[p + 1] - X[q + 1], X[p + 2] - X[q + 2]), a, b, age[a], age[b], how]); };
  k = 0; for (const e of edges.keys()) { offer(Math.floor(e / c), e % c); if (++k % 1500 === 0) yield; } edges.clear();
  const has = (t, v) => V[t * 3] === v || V[t * 3 + 1] === v || V[t * 3 + 2] === v;
  for (let turn = 1; heap.length; turn++) { if (turn % 300 === 0) yield; const [, a, b, ga, gb, h] = take(); if (age[a] !== ga || age[b] !== gb) continue; const x = X[a * 3] + (X[b * 3] - X[a * 3]) * h, y = X[a * 3 + 1] + (X[b * 3 + 1] - X[a * 3 + 1]) * h, z = X[a * 3 + 2] + (X[b * 3 + 2] - X[a * 3 + 2]) * h; let ok = true;
    // no triangle may turn over
    for (const [v, o] of [[a, b], [b, a]]) { for (const t of T3[v]) { if (!live[t] || has(t, o)) continue; const m = N(V[t * 3], V[t * 3 + 1], V[t * 3 + 2]), ox = X[v * 3], oy = X[v * 3 + 1], oz = X[v * 3 + 2]; X[v * 3] = x; X[v * 3 + 1] = y; X[v * 3 + 2] = z; const r = N(V[t * 3], V[t * 3 + 1], V[t * 3 + 2]); X[v * 3] = ox; X[v * 3 + 1] = oy; X[v * 3 + 2] = oz; if (m[0] * r[0] + m[1] * r[1] + m[2] * r[2] < .3 * Math.hypot(...m) * Math.hypot(...r)) { ok = false; break; } } if (!ok) break; } if (!ok) continue;
    X[a * 3] = x; X[a * 3 + 1] = y; X[a * 3 + 2] = z; for (let e = 0; e < 11; e++) Q[a * 11 + e] += Q[b * 11 + e]; age[a]++; age[b] = -1; for (const t of T3[b]) { if (!live[t]) continue; if (has(t, a)) { live[t] = 0; continue; } for (let e = 0; e < 3; e++) if (V[t * 3 + e] === b) V[t * 3 + e] = a; T3[a].push(t); } T3[b] = []; T3[a] = T3[a].filter(t => live[t]); const near = new Set(); for (const t of T3[a]) for (let e = 0; e < 3; e++) if (V[t * 3 + e] !== a) near.add(V[t * 3 + e]); for (const v of near) offer(a, v); }
  yield; const ids = [], pos = []; for (let t = 0; t < n; t++) if (live[t]) for (let e = 0; e < 3; e++) { const v = V[t * 3 + e] * 3; ids.push(t * 3 + e); pos.push(X[v], X[v + 1], X[v + 2]); }
  yield; return ids.length > n * 3 * .85 ? null : pick(g, ids, false, pos);
}
// the simple shape of g, or null while it is not there yet. Somebody writes into g (a dent, a cable): the simple shape is made anew once it lies still, and not at all for what never does
function lowOf(g, cell, stroke, lv = 0) {
  const e = lows[lv].get(g); if (e && e.v === stamp(g)) return e.g; if (e && e.tries > 3) return null;
  if (e && e.last !== stamp(g)) { e.last = stamp(g); e.still = 0; return null; } if (e && ++e.still < 90) return null;
  if (!waiting[lv].has(g)) { waiting[lv].add(g); queue.push({ lv, g, cell, stroke, tries: (e?.tries || 0) + 1 }); } return null;
}
let job = null; function work(ms) {
  const t0 = performance.now(); while (performance.now() - t0 < ms) { if (!job) { const q = queue.shift(); if (!q) return; job = { ...q, v: stamp(q.g), it: simpler(q.g, q.cell, q.stroke, AFAR.part[q.lv > 1 ? 1 : 0]) }; } const r = job.it.next(); if (!r.done) continue; const low = lows[job.lv]; low.get(job.g)?.g?.dispose(); low.set(job.g, { g: r.value, v: job.v, last: job.v, still: 0, tries: job.tries }); waiting[job.lv].delete(job.g); job = null; }
}
export async function afar(S, cam) {
  if (!AFAR.on) return null;
  const list = await fetch(new URL('./people/far.bin', import.meta.url)).then(r => r.arrayBuffer()).catch(() => null), short = {}; if (list) { const D = new DataView(list), n = D.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(list, 4, n))); let o = 4 + n; o += o % 2; for (const [who, body, ink, points, inked] of head) { (short[who] ||= []).push({ body: new Uint16Array(list, o, body), ink: new Uint16Array(list, o + body * 2, ink), points, inked }); o += (body + ink) * 2; } }
  const few = new WeakMap(), shorter = (g, ids, n) => { let f = few.get(ids); if (!f) { if (g.attributes.position.count !== n) return g; f = new T.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new T.BufferAttribute(ids, 1)); few.set(ids, f); } return f; };
  const F = new T.Frustum(), M = new T.Matrix4(), ball = new T.Sphere(), eye = new T.Vector3(), mid = new T.Vector3(), was = []; let near = 1; const far = new WeakMap(), state = new WeakMap();
  const lend = (m, g) => { was.push([m, m.geometry, m.layers.mask]); if (g) m.geometry = g; else m.layers.mask = 0; };
  const thin = (m, cell, stroke, lv = 0) => { if (!m.isMesh || !m.layers.mask || !m.visible) return; const g = m.geometry, k = shapeOf(g); if (!k) return; if (k === 'hull' && !lv) { if (m.material.side === T.BackSide) lend(m, null); return; } const l = lowOf(g, cell, stroke, lv); if (l) lend(m, l); };
  // how big a thing is, asked once a second or so: some of them open, fall over, or are put on
  const size = root => { let s = state.get(root); if (!s) state.set(root, s = { n: 0, r: 1, c: new T.Vector3(), meshes: [] }); if (s.n-- <= 0) { s.n = 50 + Math.random() * 30; const packed = root.children.filter(m => m.userData.packed); s.meshes = []; root.traverse(m => { if (m.isMesh && (m.userData.packed || m.layers.mask)) s.meshes.push(m); }); ball.makeEmpty(); for (const m of packed.length ? packed : s.meshes) { if (!m.boundingSphere && !m.geometry.boundingSphere && !m.geometry.isInstancedBufferGeometry && m.geometry.attributes.position) m.geometry.computeBoundingSphere(); const b = m.boundingSphere || m.geometry.boundingSphere; if (b && b.radius > 0) { const w = b.clone().applyMatrix4(m.matrixWorld); ball.isEmpty() ? ball.copy(w) : ball.union(w); } } s.r = ball.isEmpty() ? 1 : ball.radius; s.c.copy(ball.isEmpty() ? root.position : ball.center).sub(root.position); } return s; };
  const done = new Set();
  function thing(root, most = 99, fine = 1) {
    if (!root || !root.visible || root.parent !== S.scene || done.has(root)) return; done.add(root); const s = size(root), r = Math.min(s.r, most), d = eye.distanceTo(mid.copy(root.position).add(s.c)) - r, old = far.get(root) || 0, Q = AFAR.mid, lv = Math.max(s.r > AFAR.big && near < .85 ? 1 : 0, d > AFAR.from * near - (old === 2 ? AFAR.back : 0) ? 2 : d > Math.min(AFAR.from, Q.from + (Q.by - 1) * r) * near - (old ? AFAR.back : 0) ? 1 : 0); far.set(root, lv);
    // out of the view: what is not left out by itself (a monster that bends its own mesh) is left out here
    ball.center.copy(mid); ball.radius = s.r * 1.4 + .8; if (!F.intersectsSphere(ball)) { for (const m of s.meshes) if (m.layers.mask) lend(m, null); return; } if (!lv) return; const N = lv === 2 ? AFAR : Q, cell = Math.min(N.most, Math.max(N.least, r * 2 * N.cell)); for (const m of s.meshes) thin(m, cell, N.stroke * fine, lv === 2 ? 0 : 1);
  }
  function person(B) {
    const R = B.root; if (!R.visible || !R.parent) return; const ink = B.kit.ink, all = state.get(R) || state.set(R, (() => { const l = []; R.traverse(m => { if (m.isMesh) l.push(m); }); return l; })()).get(R); ball.center.copy(R.position); ball.center.y += .9; ball.radius = 2.4;
    if (!F.intersectsSphere(ball)) { for (const m of all) if (m.layers.mask) lend(m, null); return; }
    const d = eye.distanceTo(ball.center), old = far.get(R) || 0, lv = d > AFAR.person * near - (old === 2 ? AFAR.back : 0) ? 2 : d > AFAR.half * near - (old ? AFAR.back : 0) ? 1 : 0, L = short[B.who], q = L?.[lv - 1]; far.set(R, lv); if (!L) return;
    // his shadow on the ground is flat: the shortest list always does
    if (ink) for (const m of all) if (m !== ink && m.geometry === ink.geometry && m.isSkinnedMesh && m.layers.mask && m.visible) lend(m, shorter(m.geometry, L[1].ink, L[1].inked)); if (!q) return;
    for (const m of all) { if (!m.isSkinnedMesh || !m.layers.mask || !m.visible) continue; if (m === B.skin) lend(m, shorter(m.geometry, q.body, q.points)); else if (m === ink) lend(m, d > AFAR.bare * near ? null : shorter(m.geometry, q.ink, q.inked)); }
  }
  const before = S.scene.onBeforeRender, after = S.scene.onAfterRender; let frame = 0;
  S.scene.onBeforeRender = function (r, s, c, t) {
    before.call(this, r, s, c, t); if (c !== cam) return; M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(M); eye.setFromMatrixPosition(cam.matrixWorld);
    // his mouth is one short stroke
    if (S.man) thing(S.man, 99, .3);
    for (const h of S.hunts || []) thing(h.A?.root); for (const A of S.here || []) if (A.moving) done.add(A.root); else thing(A.root, A.wear ? .3 : A.item?.size ? Math.hypot(...A.item.size) / 2 * A.root.scale.x : 99); for (const g of S.distant || []) thing(g, 2); for (const o of S.scene.children) if (o.userData.kit) thing(o, AFAR.behind.test(o.name) ? 1.5 : 99); done.clear();  for (const B of S.scene.userData.folk || []) person(B);
    for (const l of S.pieces || []) { if (!l.all.visible) continue; const i = AFAR.piece.findIndex((q, n) => l.d > q.from * near - (l.lv === n ? AFAR.back : 0)); l.lv = i; if (i >= 0) for (const m of l.all.children) thin(m, AFAR.piece[i].cell, AFAR.piece[i].stroke, i + 2); }
  };
  S.scene.onAfterRender = function (r, s, c, t) { while (was.length) { const [m, g, k] = was.pop(); m.geometry = g; m.layers.mask = k; } if (c === cam) { const [a, b, low] = AFAR.tight, k = Math.min(1, Math.max(low, 1 - (r.info.render.triangles - a) / b)); if (Math.abs(k - near) > .03) near += (k - near) * .1; } after.call(this, r, s, c, t); };
  return { step() { work(AFAR.slice); }, get near() { return near; }, get left() { return queue.length + (job ? 1 : 0); }, all() { while (queue.length || job) work(50); } };
}
