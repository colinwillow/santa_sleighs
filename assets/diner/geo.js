// Shapes the diner needs: things that run round a rounded car body. A "way" is a line on the ground seen from above: way.at(s) = place and outward direction after s metres.
import * as T from 'three';
import { rnd } from '../../pieces/corner/build.js';
// picture slots in plates.webp (plates.py)
export const PL = { enamel: [0, 0, 1024, 256], inside: [0, 256, 1024, 320], menu: [1024, 0, 640, 420], juke: [1664, 0, 384, 576], vinyl: [0, 576, 512, 512], floor: [512, 576, 512, 512], coffee: [1024, 420, 512, 341], till: [1024, 761, 384, 256], tv: [1536, 576, 512, 341], pie: [1536, 917, 256, 256], cream: [1792, 917, 256, 256], wreath: [1024, 1017, 384, 384], labels: [0, 1088, 512, 256], formica: [512, 1088, 512, 256], postA: [0, 1344, 340, 512], postB: [340, 1344, 340, 512], open: [680, 1408, 384, 256], ceil: [680, 1664, 384, 384], wood: [1408, 1344, 640, 640], seat: [1072, 1700, 320, 320], wc: [1068, 1404, 336, 288], slips: [0, 1860, 340, 184], card: [1412, 1178, 240, 150], digits: [1400, 1986, 640, 60], cig: [342, 1860, 334, 184], ice: [1656, 1184, 200, 150], order: [1862, 1184, 110, 150], drive: [1408, 762, 126, 388] };
export const CH = { hi: 0xd2ccae, mid: 0x9c9a84, lo: 0x5f6153, dk: 0x33372f, steel: 0x8b8c79 };
// rounded rectangle, starting at the front left where the straight begins, then right, round the end, back, and home
export function around(hx, hz, R, cx = 0, cz = 0, k = 5) {
  const a = hx - R, b = hz - R, q = R * Math.PI / 2, L = [2 * a, q, 2 * b, q, 2 * a, q, 2 * b, q], all = L.reduce((s, x) => s + x, 0), C = [[a, b], [a, -b], [-a, -b], [-a, b]], cuts = []; let s0 = 0; const S = [];
  L.forEach((l, i) => { S.push(s0); if (i % 2) for (let j = 0; j <= k; j++) cuts.push(s0 + l * j / k); s0 += l; });
  const at = s => { s = ((s % all) + all) % all; let i = 7; while (i && s < S[i]) i--; const t = s - S[i], e = i >> 1, A = Math.PI / 2 - e * Math.PI / 2; let n, p; if (i % 2) { const w = A - t / R; n = [Math.cos(w), Math.sin(w)]; p = [C[e][0] + n[0] * R, C[e][1] + n[1] * R]; } else { n = [Math.cos(A), Math.sin(A)]; const c = C[(e + 3) % 4], d = [n[1], -n[0]]; p = [c[0] + n[0] * R + d[0] * t, c[1] + n[1] * R + d[1] * t]; } return { x: p[0] + cx, z: p[1] + cz, nx: n[0], nz: n[1] }; };
  return { at, all, S, cuts: [-1, 0, 1].flatMap(m => cuts.map(c => c + m * all)) };
}
// a straight wall: from x0 at z, looking to +z (d = 1) or -z (d = -1, runs the other way)
export const plane = (x0, z, d = 1) => ({ at: s => ({ x: x0 + s * d, z, nx: 0, nz: d }), cuts: [] });
const stops = (w, a, b, st) => { const o = [a, ...w.cuts.filter(c => c > a + .01 && c < b - .01), b]; if (!st) return o; const r = [a]; for (let i = 1; i < o.length; i++) { const n = Math.max(1, Math.round((o[i] - o[i - 1]) / st)); for (let j = 1; j <= n; j++) r.push(o[i - 1] + (o[i] - o[i - 1]) * j / n); } return r; };
export const pt = (w, s, off, y) => { const p = w.at(s); return [p.x + p.nx * off, y, p.z + p.nz * off]; };
const geo = (pos, nor, uv, ix) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); if (nor) g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); else g.computeVertexNormals(); return g; };
// pull a profile [[out, y] ...] along the way from s = a to b. Going up = seen from outside, going down = seen from inside. o.smooth rounds the profile
export function sweep(B, w, a, b, prof, o = {}) {
  const S = stops(w, a, b, o.step), n = prof.length, pos = [], nor = [], uv = [], ix = [], D = []; for (let j = 1; j < n; j++) { const x = prof[j][0] - prof[j - 1][0], y = prof[j][1] - prof[j - 1][1], l = Math.hypot(x, y) || 1; D.push([y / l, -x / l, l]); }
  const tot = D.reduce((s, d) => s + d[2], 0); let v = 0;
  for (let j = 0; j < n - 1; j++) { const N = e => { if (!o.smooth) return D[j]; const k = D[j + e]; return k ? [D[j][0] + k[0], D[j][1] + k[1]] : D[j]; }, v0 = v; v += D[j][2]; const q = pos.length / 3;
    S.forEach(s => { const p = w.at(s); for (const [r, m, vv] of [[prof[j], N(-1), v0], [prof[j + 1], N(1), v]]) { pos.push(p.x + p.nx * r[0], r[1], p.z + p.nz * r[0]); const l = Math.hypot(m[0], m[1]) || 1; nor.push(p.nx * m[0] / l, m[1] / l, p.nz * m[0] / l); uv.push(...(o.pl ? [(s - a) / (b - a), vv / tot] : [s, vv])); } });
    for (let i = 0; i < S.length - 1; i++) { const k = q + i * 2; ix.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); } }
  return B.add(geo(pos, nor, uv, ix), { keepUV: [1, 1], ...o });
}
// polished half round bars, one above the other: light on top, dull front, dark below
export function ribs(B, w, a, b, y, h, n, d = .05, o = {}) { const k = h / n, z = o.off || 0; for (let i = 0; i < n; i++) { const q = y + i * k; sweep(B, w, a, b, [[z, q], [z + d, q + k * .28]], { c: CH.lo, ink: 0, ...o }); sweep(B, w, a, b, [[z + d, q + k * .28], [z + d, q + k * .70]], { c: CH.mid, t: 'metal', ink: 0, ...o }); sweep(B, w, a, b, [[z + d, q + k * .70], [z, q + k]], { c: CH.hi, e: .25, ink: 0, ...o }); } }
// a loop round a hole with soft corners, as [s, y] points, and its partner on the edge of the panel
export function hole(w, a, b, y0, y1, q, box) {
  const [A, Bb, Y0, Y1] = box, H = [], O = [], add = (s, y, S, Y) => { H.push([s, y]); O.push([S, Y]); }, mid = (p, r) => w.cuts.filter(c => c > p + .01 && c < r - .01), K = [0, .25, .5, .75, 1];
  const turn = (cx, cy, a0, X, Y) => K.forEach(t => { const g = (a0 + 90 * t) * Math.PI / 180, s = cx + Math.cos(g) * q, y = cy + Math.sin(g) * q, first = a0 % 180 === 0; t === .5 ? add(s, y, X, Y) : (t < .5) === first ? add(s, y, X, y) : add(s, y, s, Y); });
  turn(b - q, y1 - q, 0, Bb, Y1); mid(a + q, b - q).reverse().forEach(s => add(s, y1, s, Y1)); turn(a + q, y1 - q, 90, A, Y1); turn(a + q, y0 + q, 180, A, Y0); mid(a + q, b - q).forEach(s => add(s, y0, s, Y0)); turn(b - q, y0 + q, 270, Bb, Y0);
  return { H, O };
}
// skin between two loops of points in space
export function skin(B, P, Q, o = {}, shut = true) { const pos = [], uv = [], n = P.length; for (let i = 0; i < (shut ? n : n - 1); i++) { const j = (i + 1) % n; for (const [p, u, v] of [[P[i], 0, 0], [P[j], 1, 0], [Q[i], 0, 1], [P[j], 1, 0], [Q[j], 1, 1], [Q[i], 0, 1]]) { pos.push(...p); uv.push(u, v); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals(); return B.add(g, o); }
const grow = (H, cx, cy, d) => H.map(([s, y]) => { const x = s - cx[0], z = y - cx[1], k = (Math.abs(x) + d) / (Math.abs(x) || 1), m = (Math.abs(z) + d) / (Math.abs(z) || 1); return [cx[0] + x * Math.min(k, 9), cx[1] + z * Math.min(m, 9)]; });
// a wall panel with one window in it: panel, proud frame, reveal. face = off of the panel, deep = off where the reveal ends (smaller = towards the inside)
export function pane(B, w, box, win, q, face, deep, o = {}) {
  const [a, b, y0, y1] = win, { H, O } = hole(w, a, b, y0, y1, q, box), M = (L, f) => L.map(([s, y]) => pt(w, s, f, y)), c = [(a + b) / 2, (y0 + y1) / 2], sg = Math.sign(face - deep) || 1, fr = o.frame ?? .055, G = grow(H, c, 0, fr), pr = face + sg * .03;
  skin(B, M(H, face), M(O, face), { c: CH.steel, t: 'metal', ink: 0, ...o.wall });
  if (fr) { skin(B, M(H, pr), M(G, pr), { c: CH.hi, t: 'metal', ink: .011, ang: 60, ...o.trim }); skin(B, M(G, pr), M(G, face), { c: CH.lo, ink: 0, ...o.trimSide }); }
  skin(B, M(H, deep), M(H, pr), { c: 0x5b5848, ink: .008, ang: 60, ...o.reveal }); return H;
}
// flat pane filling a hole loop at depth off
export function fill(B, w, H, off, o) { const n = H.length, cx = (Math.min(...H.map(h => h[0])) + Math.max(...H.map(h => h[0]))) / 2, cy = (H[0][1] + H[n >> 1][1]) / 2, c = pt(w, cx, off, cy), pos = [], x = H.map(h => h[0]), y = H.map(h => h[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), uv = [], U = h => [(h[0] - x0) / (x1 - x0), (h[1] - y0) / (y1 - y0)]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; pos.push(...c, ...pt(w, H[i][0], off, H[i][1]), ...pt(w, H[j][0], off, H[j][1])); uv.push(.5, .5, ...U(H[i]), ...U(H[j])); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals(); return B.add(g, { ink: 0, ...o }); }
// the lid: flat top inside a way
export function lid(B, w, off, y, o, down) { const L = []; let p = -9; for (const c of [...w.cuts.filter(c => c >= 0 && c < w.all - .01)]) { if (c - p > .01) L.push(pt(w, c, off, y)); p = c; } if (down) L.reverse(); return B.poly(L, o); }
// snow lying on a rounded edge: prof(t) = [out, y] of the roof with t = 0 low .. 1 high (below 0 = hanging over the edge). A thick soft roll in lobes, its lower lip between lo and hi, fat where it hangs lowest
export function blanket(B, w, a, b, prof, o) {
  const R = rnd(o.seed || 1), f = [0, 1, 2, 3].map(() => R() * 6.28), S = stops(w, a, b, o.step || .24), pos = [], uv = [], ix = [], n = 6, lo = o.lo ?? .3, hi = o.hi ?? .75, h = o.h ?? .1, P0 = prof(0), P = t => t < 0 ? [P0[0] + .02, P0[1] + t] : prof(Math.min(1, t));
  // lobes of uneven length, laid out first
  const E = [a]; while (E.at(-1) < b) E.push(E.at(-1) + .5 + R() * R() * 1.5); E[E.length - 1] = b; const D = E.map(() => .25 + R() * .75);
  S.forEach(s => { let i = 0; while (i < E.length - 2 && s > E[i + 1]) i++; const u = (s - E[i]) / (E[i + 1] - E[i] || 1), k = Math.pow(Math.max(0, 4 * u * (1 - u)), .55), e = Math.min(1, Math.min(s - a, b - s) / .35 + .1), deep = k * D[i] * e, t0 = hi - (hi - lo) * deep, H = h * (.45 + .55 * e) * (.75 + .55 * deep + .12 * Math.sin(s * 2.3 + f[0]));
    const up = (t, q) => { const c = P(t), A = P(t + .03), Z = P(t - .03), x = A[0] - Z[0], y = A[1] - Z[1], l = Math.hypot(x, y) || 1; return [c[0] + y / l * q, c[1] - x / l * q]; }, g = 1 - t0;
    [up(t0 + .05, -.02), up(t0 - .02, H * .75), up(t0 + .03, H * 1.6), up(t0 + g * .28, H * 1.75), up(t0 + g * .65, H * 1.15), [P(1)[0] - (o.back ?? .3), P(1)[1] + H * .5]].forEach(([x, y], j) => { pos.push(...pt(w, s, x, y)); uv.push(s * .9 + f[0], j * .3); }); });
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n - 1; j++) { const k = i * n + j; ix.push(k, k + n, k + 1, k + n, k + n + 1, k + 1); }
  return B.add(geo(pos, null, uv, ix), { c: 0xd2c8aa, snow: 1, gloss: o.lit ?? .45, rim: 0, ink: 0, hull: o.hull ?? 1, keepUV: [1, 1] });
}
// upright round thing from a side line [[r, y] ...]
export function turned(B, pts, o = {}, seg = 14) { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg); return B.add(g, { hull: 1, ink: .008, ang: 40, ...o }); }
export const icicles = (B, w, a, b, off, y, seed, n) => { const R = rnd(seed); let s = a + R(); for (let i = 0; i < n && s < b; i++) { const l = .1 + R() * R() * .34, p = pt(w, s, off, y), g = new T.ConeGeometry(.012 + l * .055, l, 5); g.rotateX(Math.PI); g.translate(p[0], p[1] - l / 2, p[2]); B.add(g, { free: 1, c: 0x9adbcd, e: .7, ink: 0, hull: l > .2 ? 1 : 0 }); s += R() < .55 ? .08 + R() * .12 : .7 + R() * (b - a) / n * 1.7; } };
// ---- for the things inside
// lays a picture over a shape from its six sides: m = metres the whole picture covers, at u0, v0
export function wrap(g, m, u0 = 0, v0 = 0) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, u = [], c = x => Math.max(0, Math.min(1, x)); g.computeBoundingBox(); const b = g.boundingBox.min; for (let i = 0; i < P.count; i++) { const f = i - i % 3, x = Math.abs(N.getX(f)), y = Math.abs(N.getY(f)), z = Math.abs(N.getZ(f)), X = P.getX(i) - b.x, Y = P.getY(i) - b.y, Z = P.getZ(i) - b.z, q = y > x && y > z ? [Z, X] : x > z ? [Z, Y] : [X, Y]; u.push(c(u0 + q[0] / m), c(v0 + q[1] / m)); } g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); return g; }
// soft box as a geometry
export function soft(x0, x1, y0, y1, z0, z1, b) { const s = new T.Shape(); s.moveTo(x0 + b, y0 + b); s.lineTo(x1 - b, y0 + b); s.lineTo(x1 - b, y1 - b); s.lineTo(x0 + b, y1 - b); const g = new T.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 }); g.translate(0, 0, z0 + b); return g; }
// flat top inside a way with a picture on it, seen from above
export function top(B, w, off, y, o) { const L = []; let p = -9; for (const c of w.cuts.filter(c => c >= 0 && c < w.all - .001)) { if (c - p > .001) L.push(pt(w, c, off, y)); p = c; } const x = L.map(q => q[0]), z = L.map(q => q[2]), x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z), z1 = Math.max(...z), pos = [], uv = [], put = q => { pos.push(...q); const a = (q[0] - x0) / (x1 - x0), b = (q[2] - z0) / (z1 - z0); uv.push(...(o.turn ? [b, a] : [a, 1 - b])); }; for (let i = 1; i < L.length - 1; i++) { put(L[0]); put(L[i]); put(L[i + 1]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals(); return B.add(g, { ink: 0, ...o }); }
// round thing with a picture on it seen from above (pie, stool)
export function disc(B, pts, r, o, seg = 16) { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg).toNonIndexed(), P = g.attributes.position, u = []; for (let i = 0; i < P.count; i++) u.push(Math.max(0, Math.min(1, .5 + P.getX(i) / r / 2)), Math.max(0, Math.min(1, .5 - P.getZ(i) / r / 2))); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); return B.add(g, { hull: 1, ink: 0, ...o }); }
// Where a thing stands. The same drawing code makes the single item and the one in the room: K.B = what never moves (in the room all of it shares one mesh), K.part = what does.
export function stand(P, o = {}) {
  const pre = o.pre || '', at = o.at || [0, 0, 0], ry = o.ry || 0, c = Math.cos(ry), s = Math.sin(ry), go = ([x, y, z]) => [at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c], B = o.into || P.part('body', { mat: o.mat || 'metal', hp: o.hp ?? 20 });
  if (o.into) B.push(...at, ry); const acts = {}, steps = [], turn = Math.abs(s) > .7;
  return { B, ry, pre, y0: at[1], acts, steps, part: (n, q = {}) => P.part(pre + n, { ...q, at: q.parent ? q.at : go(q.at || [0, 0, 0]), rot: q.parent ? q.rot : [q.rot?.[0] || 0, ry + (q.rot?.[1] || 0), q.rot?.[2] || 0], parent: q.parent && pre + q.parent }), of: (p, n) => p[pre + n], spot: (n, a, r = 0) => P.spot(pre + n, go(a), [0, ry + r, 0]),
    box: (x0, x1, y0, y1, z0, z1) => { const a = go([x0, y0, z0]), b = go([x1, y1, z1]); P.box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1], Math.min(a[2], b[2]), Math.max(a[2], b[2])); }, round: (x, z, r, y0, y1) => { const a = go([x, y0, z]); P.round(a[0], a[2], r, a[1], a[1] + y1 - y0); }, light: (a, r, col) => { if (!o.into) P.light(go(a), r, col); },
    sub(q) { const S = stand(P, { into: B, at: go(q), ry, pre }); S.acts = acts; S.act = (n, a) => { acts[pre + n] = a; }; S.step = f => { steps.push(f); }; return S; }, act(n, a) { acts[pre + n] = a; }, step(f) { steps.push(f); }, done() { if (o.into) B.pop(); return { acts, step(dt, t, p, st) { for (const f of steps) f(dt, t, p, st); } }; } };
}
