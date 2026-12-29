// The slow sums of afar.js, without three.js, so that they can be done beside the picture: this file is also its own worker (afar.js starts it). The same functions run in the page where there is no worker or somebody can't wait (AF.all()).
// P, C, K, U, J: the numbers of position, color, aK, uv, skinIndex (or none); cz, kz: how many of them a corner has. Gives { ids: which corners stay, pos, uv } or null when hardly anything would go
export function* fold({ P, C, K, U, J, cz, kz, cell, part, crumb, err }) {
  // one edge after the other is folded together, always the one that changes the shape least, until that would be more than the allowed error. Edges of a colour and open edges hold on to their line. Corners stay joined, so nothing tears; what is smaller than a part of the cell goes
  const n = P.length / 9 | 0, V = new Int32Array(n * 3), at = new Map(), X = []; let c = 0;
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
  for (let t = 0; t < n; t++) if (live[t]) { const b = box.get(root(V[t * 3])); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < cell * crumb) live[t] = 0; }
  yield; let k = 0; for (const [e, l] of edges) { if (l.length === 2 && !paint(l[0], l[1])) continue; const p = Math.floor(e / c), q = e % c, dx = X[q * 3] - X[p * 3], dy = X[q * 3 + 1] - X[p * 3 + 1], dz = X[q * 3 + 2] - X[p * 3 + 2], L = Math.hypot(dx, dy, dz); if (L < 1e-9) continue;
    for (const t of l) { const m = N(V[t * 3], V[t * 3 + 1], V[t * 3 + 2]), x = m[1] * dz - m[2] * dy, y = m[2] * dx - m[0] * dz, z = m[0] * dy - m[1] * dx, h = Math.hypot(x, y, z); if (h > 1e-14) { plane(p, x / h, y / h, z / h, p, L * L); plane(q, x / h, y / h, z / h, p, L * L); } } if (++k % 800 === 0) yield; }
  // a heap of edges, cheapest first; an old entry is known by its corners' age
  const lim = new Float64Array(c); for (let v = 0; v < c; v++) { const b = box.get(root(v)); lim[v] = Math.min(cell * err, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * part) ** 2; }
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
  yield; if (ids.length > n * 3 * .85) return null;
  // a corner that has moved has another place in its paint too: carried on straight from the triangle as it was (else boards turn into slanting cracks). A painted plate is never left: its own bit of the sheet is the limit
  if (!U) return { ids, pos };
  const sheet = t => kz && K[t * 3 * kz] > 90, area = new Map(); for (let t = 0; t < n; t++) if (sheet(t)) { const v = root(V[t * 3]); let b = area.get(v); if (!b) area.set(v, b = [1e9, 1e9, -1e9, -1e9]); for (let e = 0; e < 3; e++) { const i = (t * 3 + e) * 2; b[0] = Math.min(b[0], U[i]); b[1] = Math.min(b[1], U[i + 1]); b[2] = Math.max(b[2], U[i]); b[3] = Math.max(b[3], U[i + 1]); } }
  const uv = new Float32Array(ids.length * 2); for (let i = 0; i < ids.length; i++) {
    const t = Math.floor(ids[i] / 3), o = t * 9, w = t * 6; let u0 = U[ids[i] * 2], u1 = U[ids[i] * 2 + 1];
    const ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], dx = pos[i * 3] - P[o], dy = pos[i * 3 + 1] - P[o + 1], dz = pos[i * 3 + 2] - P[o + 2];
    const aa = ax * ax + ay * ay + az * az, bb = bx * bx + by * by + bz * bz, ab = ax * bx + ay * by + az * bz, D = aa * bb - ab * ab;
    if (D > .002 * aa * bb) { const da = dx * ax + dy * ay + dz * az, db = dx * bx + dy * by + dz * bz, p = (bb * da - ab * db) / D, q = (aa * db - ab * da) / D; u0 = U[w] + p * (U[w + 2] - U[w]) + q * (U[w + 4] - U[w]); u1 = U[w + 1] + p * (U[w + 3] - U[w + 1]) + q * (U[w + 5] - U[w + 1]); if (sheet(t)) { const b = area.get(root(V[t * 3])); if (b) { u0 = Math.min(b[2], Math.max(b[0], u0)); u1 = Math.min(b[3], Math.max(b[1], u1)); } } }
    uv[i * 2] = u0; uv[i * 2 + 1] = u1; if (i % 3000 === 2999) yield; }
  return { ids, pos, uv };
}
// where in a part there is something, in blocks of half a metre. L: [numbers, how many a point has, points, the 16 of where it stands]
export function* blocks(L) {
  const at = new Map(), out = []; let n = 0; for (const [p, z, count, m] of L) for (let i = 0; i < count; i += 3) { if (++n % 400 === 0) yield; let x = 0, y = 0, w = 0; for (let k = 0; k < 3 && i + k < count; k++) { const e = (i + k) * z; x += p[e]; y += p[e + 1]; w += p[e + 2]; } x /= 3; y /= 3; w /= 3;
    const q = 1 / (m[3] * x + m[7] * y + m[11] * w + m[15]), a = (m[0] * x + m[4] * y + m[8] * w + m[12]) * q, b = (m[1] * x + m[5] * y + m[9] * w + m[13]) * q, c = (m[2] * x + m[6] * y + m[10] * w + m[14]) * q, key = ((Math.round(a * 2) + 8192) * 16384 + Math.round(b * 2) + 8192) * 16384 + Math.round(c * 2) + 8192; if (!at.has(key)) { at.set(key, 1); out.push(a, b, c); } }
  return new Float64Array(out);
}
const WORK = { fold, blocks }, inside = typeof WorkerGlobalScope !== 'undefined';
if (inside) onmessage = e => { const { id, what, q } = e.data, it = WORK[what](q); let r; do r = it.next(); while (!r.done); r = r.value; if (what === 'fold' && r) r = { ids: new Uint32Array(r.ids), pos: new Float32Array(r.pos), uv: r.uv }; postMessage({ id, r }, r ? (r.buffer ? [r.buffer] : [r.ids.buffer, r.pos.buffer, ...(r.uv ? [r.uv.buffer] : [])]) : []); };
// aside('fold', q) -> { done, r } that fills itself, or null where there is no worker (then do it here)
let job = null, dead = false, id = 0; const open = new Map();
export function aside(what, q) {
  if (dead) return null; if (!job) try { job = new Worker(new URL(import.meta.url), { type: 'module' }); job.onmessage = e => { const o = open.get(e.data.id); open.delete(e.data.id); if (o) { o.r = e.data.r; o.done = true; } }; job.onerror = e => { e.preventDefault?.(); dead = true; job.terminate(); for (const o of open.values()) o.lost = true; open.clear(); }; } catch { dead = true; return null; }
  const o = { done: false, lost: false, r: null }; open.set(++id, o); job.postMessage({ id, what, q }); return o;
}
